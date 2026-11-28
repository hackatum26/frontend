// The tag filter's replacement: a hidable sidebar listing courses → lectures, with a search box.
// Checking a lecture filters the map (OR within the picks); search narrows the list only.
import { Filter, PanelLeftClose } from "lucide-react";
import { useMemo, useState } from "react";
import { COURSES, LECTURES, courseShort, treeNodes } from "../data";
import { LEC, filterResult } from "../filters";
import { clearFilters, setFilter, setState, useStore } from "../store";

/** Floating button, top-left corner of the graph view; sits right against the explorer's edge, so it slides with it. */
export function ExplorerToggle() {
  const open = useStore((s) => s.filtersOpen);
  const filters = useStore((s) => s.filters);
  const { active, count } = filterResult(filters);
  return (
    <button className="ex-toggle" aria-expanded={open} aria-controls="explorer" data-count={active ? String(count) : ""}
      title="Lectures" aria-label={open ? "Hide lecture explorer" : "Open lecture explorer"} onClick={() => setState({ filtersOpen: !open })}>
      {open ? <PanelLeftClose size={16} /> : <Filter size={16} />}
    </button>
  );
}

export function Explorer() {
  const open = useStore((s) => s.filtersOpen);
  const filters = useStore((s) => s.filters);
  const picked = filters[LEC] ?? [];
  const { active, hit } = filterResult(filters);
  const [q, setQ] = useState("");
  const [shut, setShut] = useState<Set<string>>(() => new Set(COURSES.map((c) => c.id))); // collapsed course ids, transient

  const needle = q.trim().toLowerCase();
  const groups = useMemo(() => COURSES.map((c) => ({
    course: c,
    lectures: LECTURES.filter((l) => l.course === c.id &&
      (!needle || `${courseShort(l.course)} ${l.no} ${l.title}`.toLowerCase().includes(needle))),
  })).filter((g) => g.lectures.length), [needle]);

  return (
    <aside className={`explorer${open ? "" : " closed"}`} id="explorer" inert={!open}>
      <div className="ex-head">
        <h2>Lectures</h2>
      </div>
      <input className="ex-search" type="search" placeholder="Search lectures…" aria-label="Search lectures"
        value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="ex-list">
        {groups.map(({ course, lectures }) => {
          const closed = !needle && shut.has(course.id); // a search match always expands its course
          return (
            <div className="ex-group" key={course.id}>
              <button className="ex-group-head" aria-expanded={!closed}
                onClick={() => setShut((s) => { const n = new Set(s); if (n.has(course.id)) n.delete(course.id); else n.add(course.id); return n; })}>
                <span className={`ex-caret ${closed ? "closed" : ""}`}>▾</span>{course.title}
              </button>
              {!closed && lectures.map((l) => (
                <button key={l.key} className="ex-row" aria-pressed={picked.includes(l.key)} onClick={() => setFilter(LEC, l.key)}>
                  <span>{courseShort(l.course)} {l.no} · {l.title}</span>
                </button>
              ))}
            </div>
          );
        })}
      </div>
      <div className="ex-foot" hidden={!active}>
        <span>{active && `${hit.size} of ${treeNodes.length} boxes match`}</span>
        <button className="btn btn-small" onClick={clearFilters}>Clear</button>
      </div>
    </aside>
  );
}
