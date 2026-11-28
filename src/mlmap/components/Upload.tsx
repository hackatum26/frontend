// The upload view: a Professor picks a Course, chooses what kind of material it is
// (slides, exercises or reading material) and drops the PDFs in.
// "Ingest" is mocked (src/api/mock.ts): nothing leaves the browser. Uploading a PDF for the split-off
// course (DBS) makes that course appear in the map and the lectures.
import { useEffect, useRef, useState, type DragEvent } from "react";
import { HIDDEN_COURSE, HIDDEN_COURSE_TITLE, HIDDEN_ROOT, isHiddenCourseUnlocked, mockUpload, resetMockUploads } from "@/api/mock";
import { invalidateMapData } from "@/api/client";
import type { Course } from "@/api/types";
import { UPLOAD_COURSES } from "../data";
import { saveSettings } from "../settings";
import { useStore } from "../store";

/** The kinds of material, as the pipeline's queue folders name them (queue/{course}/{kind}/…). */
const TYPES = [
  { id: "lecture", label: "Slides", hint: "The lecture's slide deck. The lecture number comes from the file name (2.1_kNN.pdf → 2.1)." },
  { id: "exercise", label: "Exercises", hint: "Problem sheets; a solution is paired by name (sheet.pdf + sheet_solution.pdf)." },
  { id: "reading", label: "Reading material", hint: "Lecture notes, papers and other reading." },
] as const;

/** Reloads the app with the newly uploaded course, opened in a view. The data is loaded once at start. */
function reloadInto(view: "map" | "lectures") {
  saveSettings({ view, lecTab: view === "lectures" ? HIDDEN_COURSE : "all" });
  invalidateMapData();
  window.location.hash = view === "map" ? HIDDEN_ROOT : "";
  window.location.reload();
}

function resetDemo() {
  resetMockUploads();
  invalidateMapData();
  saveSettings({ view: "upload", lecTab: "all" });
  window.location.hash = "";
  window.location.reload();
}

type TypeId = (typeof TYPES)[number]["id"];

type FileState =
  | { state: "waiting" }
  | { state: "uploading" }
  | { state: "done" }
  | { state: "error"; message: string };

interface PickedFile {
  key: string;
  file: File;
  status: FileState;
}

/** The API only accepts PDFs, so other files are rejected before anything is sent. */
const isPdf = (f: File): boolean => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf");

let nextKey = 0;

export function Upload() {
  const view = useStore((s) => s.view);
  const [extraCourses, setExtraCourses] = useState<Course[]>([]);
  const [course, setCourse] = useState("");
  const [title, setTitle] = useState("");
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<TypeId>("lecture");
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState<{ ok: number; failed: number } | null>(null);
  /** The upload just made the split-off course appear. */
  const [unlocked, setUnlocked] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  // Software Engineering is the fake upload's lecture: always selectable, even though the data has no such course yet.
  const hiddenCourse = UPLOAD_COURSES.find((c) => c.id === HIDDEN_COURSE) ?? { id: HIDDEN_COURSE, title: HIDDEN_COURSE_TITLE };
  const uploadCourses = UPLOAD_COURSES.some((c) => c.id === HIDDEN_COURSE) ? UPLOAD_COURSES : [...UPLOAD_COURSES, hiddenCourse];
  const courses = [...uploadCourses, ...extraCourses];
  const typeInfo = TYPES.find((t) => t.id === type)!;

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
    // An added course keeps its name exactly as typed: it is sent as the lecture_id,
    // and the backend compares it character by character (e.g. "Grundlagen: Datenbanken").
    const existing = courses.find((c) => c.id === name || c.title === name);
    if (!existing) setExtraCourses([...extraCourses, { id: name, title: name }]);
    setCourse(existing?.id ?? name);
    if (nameRef.current) nameRef.current.value = "";
    setOpen(false);
  };

  const addFiles = (picked: File[]) => {
    const pdfs = picked.filter(isPdf).map((file): PickedFile => ({ key: `f${nextKey++}`, file, status: { state: "waiting" } }));
    setFiles((prev) => [...prev, ...pdfs]);
    setSummary(null);
    return picked.length - pdfs.length; // number of rejected (non-PDF) files
  };

  const removeFile = (key: string) => setFiles((prev) => prev.filter((f) => f.key !== key));

  const setStatus = (key: string, status: FileState) =>
    setFiles((prev) => prev.map((f) => (f.key === key ? { ...f, status } : f)));

  /** Switching the kind of material starts a fresh upload: one kind per upload. */
  const chooseType = (next: TypeId) => {
    if (next === type || busy) return;
    setType(next);
    setFiles([]);
    setSummary(null);
  };

  const pending = files.filter((p) => p.status.state !== "done");

  /** Sends every file that isn't uploaded yet, one request per PDF, one after another. */
  const ingest = async () => {
    if (!course || pending.length === 0 || busy) return;
    setBusy(true);
    setSummary(null);
    let ok = 0, failed = 0, newlyUnlocked = false;
    const known = uploadCourses.map((c) => c.id);
    for (const p of pending) {
      setStatus(p.key, { state: "uploading" });
      try {
        const result = await mockUpload(course, type, p.file, known);
        newlyUnlocked ||= result.unlocked;
        setStatus(p.key, { state: "done" });
        ok++;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Upload failed.";
        setStatus(p.key, { state: "error", message });
        failed++;
      }
    }
    setSummary({ ok, failed });
    if (newlyUnlocked) setUnlocked(true);
    setBusy(false);
  };

  const hint = !course
    ? "Choose a course first."
    : pending.length === 0
      ? "Add at least one PDF."
      : `${pending.length} ${pending.length === 1 ? "PDF" : "PDFs"} ready to upload as ${typeInfo.label.toLowerCase()}.`;

  return (
    <div className="upload" hidden={view !== "upload"}>
      <h2>Add lecture sources</h2>
      <label className="up-pick">
        Course
        <div className="up-row">
          <select value={course} onChange={(e) => setCourse(e.target.value)} disabled={busy}>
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
        {course && (
          <small className="up-hint">
            Course ID: <code className="up-id">{course}</code>
          </small>
        )}
      </label>
      <label className="up-pick">
        Lecture
        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="1-introduction" />
        <small className="up-hint">The new lecture this material belongs to.</small>
      </label>

      <fieldset className="up-type">
        <legend>What are you uploading?</legend>
        <div className="up-type-options" role="radiogroup" aria-label="Kind of material">
          {TYPES.map((t) => (
            <button key={t.id} type="button" role="radio" aria-checked={type === t.id}
              className="up-type-option" disabled={busy && type !== t.id}
              onClick={() => chooseType(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
        <small className="up-hint">
          {typeInfo.hint} Switching the kind starts a new upload.
        </small>
      </fieldset>

      <Drop label={typeInfo.label} files={files} disabled={busy} onAdd={addFiles} onRemove={removeFile} />

      <div className="up-actions">
        <button type="button" className="btn btn-primary" disabled={!course || pending.length === 0 || busy} onClick={ingest}>
          {busy ? "Uploading…" : "Ingest"}
        </button>
        <span className="up-hint" role="status">
          {summary
            ? summary.failed === 0
              ? `✓ ${summary.ok} ${summary.ok === 1 ? "PDF" : "PDFs"} uploaded as ${typeInfo.label.toLowerCase()}.`
              : `${summary.ok} uploaded, ${summary.failed} failed. Press Ingest to retry the failed ones.`
            : hint}
        </span>
      </div>

      {unlocked && (
        <div className="up-done" role="status">
          <strong>🎉 {hiddenCourse.title} was processed and added to the wiki.</strong>
          <span>Its lectures, summaries and concepts are now part of the map and the lecture view.</span>
          <div className="up-done-actions">
            <button type="button" className="btn btn-primary" onClick={() => reloadInto("map")}>Show in the map</button>
          </div>
          <LectureReview />
        </div>
      )}

      {isHiddenCourseUnlocked() && !unlocked && (
        <p className="up-reset">
          {hiddenCourse.title} is already in the wiki.{" "}
          <button type="button" className="link-btn" onClick={resetDemo}>Reset the demo (hide it again)</button>
        </p>
      )}
    </div>
  );
}

/** The quality review the professor gets after an upload. Hardcoded for the demo, like the upload itself. */
const REVIEW: { stat: string; score: number; notes: string[] }[] = [
  {
    stat: "Information Content",
    score: 4,
    notes: [
      "Covers object-oriented design, SOLID, design patterns, architecture and testing with concrete code examples (L2 S. 8–31, L3 S. 4–40).",
      "DevOps and CI/CD get only a two-slide overview (L6 S. 22–23); deployment pipelines are named but never shown.",
    ],
  },
  {
    stat: "Self-containedness",
    score: 3.5,
    notes: [
      "Most lectures can be followed without outside material; key terms are defined on first use (e.g. coupling and cohesion, L2 S. 5).",
      "The design pattern slides defer to the Gang of Four book for structure and trade-offs they don't explain themselves (L3 S. 12, 19, 27).",
    ],
  },
  {
    stat: "Understandability",
    score: 2.5,
    notes: [
      "Dense text slides with up to 14 bullet points and no figures make the architecture part hard to follow (L4 S. 9–17).",
      "UML diagrams are shown without walking through them, and the Observer example switches notation mid-way (L3 S. 21–24).",
    ],
  },
];

/** 1–5 stars in steps of 0.5. */
function Stars({ score }: { score: number }) {
  return (
    <span className="stars" role="img" aria-label={`${score} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={`star ${score >= i ? "full" : score >= i - 0.5 ? "half" : ""}`} aria-hidden="true">★</span>
      ))}
      <span className="stars-num">{score.toFixed(1)}</span>
    </span>
  );
}

function LectureReview() {
  return (
    <div className="up-review">
      <span className="up-review-title">Lecture quality review</span>
      {REVIEW.map((r) => (
        <div key={r.stat} className="up-review-stat">
          <div className="up-review-head"><b>{r.stat}</b><Stars score={r.score} /></div>
          <ul>{r.notes.map((n) => <li key={n}>{n}</li>)}</ul>
        </div>
      ))}
    </div>
  );
}

const STATUS_ICON: Record<FileState["state"], string> = { waiting: "", uploading: "⏳", done: "✓", error: "✗" };

interface DropProps {
  label: string;
  files: PickedFile[];
  disabled: boolean;
  /** Returns how many of the files were rejected because they aren't PDFs. */
  onAdd: (files: File[]) => number;
  onRemove: (key: string) => void;
}

/** The drop zone. The <label> wrapping the file input is what opens the picker on click. */
function Drop({ label, files, disabled, onAdd, onRemove }: DropProps) {
  const [over, setOver] = useState(false);
  const [rejected, setRejected] = useState(0);
  const stop = (e: DragEvent) => { e.preventDefault(); e.stopPropagation(); };
  const add = (picked: File[]) => setRejected(onAdd(picked));

  return (
    <section className="up-field">
      <label className={`up-drop${over ? " over" : ""}`}
        onDragOver={(e) => { stop(e); if (!disabled) setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { stop(e); setOver(false); if (!disabled) add([...e.dataTransfer.files]); }}>
        <input type="file" multiple accept="application/pdf,.pdf" disabled={disabled}
          onChange={(e) => { add([...(e.target.files ?? [])]); e.target.value = ""; }} />
        <span>Drop {label.toLowerCase()} here<small>or click to browse · PDF only</small></span>
      </label>
      {rejected > 0 && (
        <small className="up-error">
          {rejected} {rejected === 1 ? "file was" : "files were"} skipped: only PDF files can be uploaded.
        </small>
      )}
      <ul className="up-files" hidden={!files.length}>
        {files.map(({ key, file, status }) => (
          <li key={key} className={`up-file is-${status.state}`} title={status.state === "error" ? status.message : undefined}>
            {STATUS_ICON[status.state] && <span aria-hidden="true">{STATUS_ICON[status.state]} </span>}
            {file.name}
            {status.state === "error" && <span className="up-file-error"> · {status.message}</span>}
            {(status.state === "waiting" || status.state === "error") && !disabled && (
              <button type="button" className="up-remove" aria-label={`Remove ${file.name}`} onClick={() => onRemove(key)}>×</button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
