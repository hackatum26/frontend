// The upload view: a Professor picks a Course, names the lecture, and drops its Sources in.
// Interface only — nothing is sent anywhere and nothing reaches the store.
import { useEffect, useRef, useState, type DragEvent } from "react";
import type { Course } from "@/api/types";
import { COURSES } from "../data";
import { useStore } from "../store";

const FIELDS = [
  { id: "slides", label: "Slides", hint: "The lecture's slide deck (PDF)." },
  { id: "exercises", label: "Exercises", hint: "Problem sheets and their solutions." },
  { id: "extra", label: "Additional material", hint: "Lecture notes, notebooks, anything else." },
] as const;

const slugify = (s: string): string => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function Upload() {
  const view = useStore((s) => s.view);
  const [extraCourses, setExtraCourses] = useState<Course[]>([]);
  const [course, setCourse] = useState("");
  const [title, setTitle] = useState("");
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const courses = [...COURSES, ...extraCourses];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const addCourse = () => {
    const name = nameRef.current?.value.trim();
    if (!name) return;
    const taken = new Set(courses.map((c) => c.id));
    const base = slugify(name) || "course";
    let id = base, n = 2;
    while (taken.has(id)) id = `${base}-${n++}`;
    setExtraCourses([...extraCourses, { id, title: name }]);
    setCourse(id);
    if (nameRef.current) nameRef.current.value = "";
    setOpen(false);
  };

  return (
    <div className="upload" hidden={view !== "upload"}>
      <h2>Add lecture sources</h2>
      <label className="up-pick">
        Course
        <div className="up-row">
          <select value={course} onChange={(e) => setCourse(e.target.value)}>
            <option value="">Choose a course…</option>
            {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
          <div className="up-popover-wrap" ref={wrapRef}>
            <button type="button" className="icon-btn" title="Add a course" aria-label="Add a course"
              onClick={() => setOpen((o) => !o)}>+</button>
            {open && (
              <div className="up-popover" role="dialog" aria-label="Add course">
                <label>
                  Course name
                  <input ref={nameRef} type="text" placeholder="Software Engineering" autoFocus
                    onKeyDown={(e) => { if (e.key === "Enter") addCourse(); else if (e.key === "Escape") setOpen(false); }} />
                </label>
                <div className="up-popover-actions">
                  <button type="button" className="btn" onClick={() => setOpen(false)}>Cancel</button>
                  <button type="button" className="btn btn-primary" onClick={addCourse}>Add</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </label>
      <label className="up-pick">
        Lecture
        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="1-introduction" />
        <small className="up-hint">The new lecture this material belongs to.</small>
      </label>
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
