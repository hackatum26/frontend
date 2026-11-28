// The upload view: a Professor picks a Lecture and drops its Sources in.
// Interface only — nothing is sent anywhere and nothing reaches the store.
import { useMemo, useState, type DragEvent } from "react";
import { COURSES, COURSE_NAMES, LECTURES } from "../data";
import { useStore } from "../store";

const FIELDS = [
  { id: "slides", label: "Slides", hint: "The lecture's slide deck (PDF)." },
  { id: "exercises", label: "Exercises", hint: "Problem sheets and their solutions." },
  { id: "extra", label: "Additional material", hint: "Lecture notes, notebooks, anything else." },
] as const;

/** A lecture part added in this session only (e.g. "2.3" alongside ML's 2.1, 2.2) — never persisted. */
interface ExtraLecture { key: string; course: string; no: string; title: string }

/** Next free part number under `base` (e.g. base "2" with 2.1, 2.2 taken → "2.3"). */
function nextSubNo(course: string, base: string, extra: ExtraLecture[]): string {
  const subs = [...LECTURES, ...extra]
    .filter((l) => l.course === course && l.no.split(".")[0] === base)
    .map((l) => Number(l.no.split(".")[1]))
    .filter((n) => !Number.isNaN(n));
  return `${base}.${(subs.length ? Math.max(...subs) : 0) + 1}`;
}

function LectureOptions({ all }: { all: (ExtraLecture | typeof LECTURES[number])[] }) {
  return (
    <>
      {COURSES.filter((c) => all.some((l) => l.course === c.id)).map((c) => (
        <optgroup key={c.id} label={COURSE_NAMES[c.id]}>
          {all.filter((l) => l.course === c.id).map((l) => (
            <option key={l.key} value={l.key}>{l.no ? `${l.no} — ${l.title}` : l.title}</option>
          ))}
        </optgroup>
      ))}
    </>
  );
}

export function Upload() {
  const view = useStore((s) => s.view);
  const [lecture, setLecture] = useState("");
  const [extra, setExtra] = useState<ExtraLecture[]>([]);
  const [parent, setParent] = useState("");
  const [title, setTitle] = useState("");
  const all = useMemo(() => [...LECTURES, ...extra], [extra]);

  const addPart = () => {
    const p = all.find((l) => l.key === parent);
    const base = p?.no.split(".")[0];
    if (!p || !base || !title.trim()) return;
    const no = nextSubNo(p.course, base, extra);
    const key = `${p.course}/${no}`;
    setExtra([...extra, { key, course: p.course, no, title: title.trim() }]);
    setLecture(key);
    setTitle("");
  };

  return (
    <div className="upload" hidden={view !== "upload"}>
      <h2>Add lecture sources</h2>
      <label className="up-pick">
        Lecture
        <select value={lecture} onChange={(e) => setLecture(e.target.value)}>
          <option value="">Choose a lecture…</option>
          <LectureOptions all={all} />
        </select>
      </label>

      <details className="up-sub">
        <summary>+ Add part</summary>
        <label className="up-pick">
          Lecture
          <select value={parent} onChange={(e) => setParent(e.target.value)}>
            <option value="">Choose a lecture…</option>
            <LectureOptions all={all} />
          </select>
        </label>
        <label className="up-pick">
          Part title
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Random Forests" />
        </label>
        <button type="button" className="btn" disabled={!parent || !title.trim()} onClick={addPart}>Add</button>
      </details>

      {FIELDS.map((f) => <Drop key={f.id} {...f} />)}
      <div className="up-actions">
        <button className="btn btn-primary">Ingest</button>
      </div>
    </div>
  );
}

/** One drop zone. The <label> wrapping the file input is what opens the picker on click. */
function Drop({ label, hint }: { label: string; hint: string }) {
  const [names, setNames] = useState<string[]>([]);
  const [over, setOver] = useState(false);
  const stop = (e: DragEvent) => { e.preventDefault(); e.stopPropagation(); };

  return (
    <section className="up-field">
      <h3>{label}</h3>
      <label className={`up-drop${over ? " over" : ""}`}
        onDragOver={(e) => { stop(e); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { stop(e); setOver(false); setNames([...e.dataTransfer.files].map((f) => f.name)); }}>
        <input type="file" multiple onChange={(e) => setNames([...(e.target.files ?? [])].map((f) => f.name))} />
        <span>Drop {label.toLowerCase()} here<small>or click to browse</small></span>
      </label>
      <small className="up-hint">{hint}</small>
      <ul className="up-files" hidden={!names.length}>
        {names.map((n) => <li key={n}>{n}</li>)}
      </ul>
    </section>
  );
}
