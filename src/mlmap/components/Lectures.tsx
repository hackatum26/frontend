// The lectures view. Tabs: "All courses" (one column of lecture cards per course) and one tab per course,
// which lists its lectures on the left and shows the selected lecture full size: its explanations in slide
// order (grouped by the lecture's sections), exercises and exam questions.
import { memo, useLayoutEffect, useMemo, useRef, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import {
  COURSES, COURSE_NAMES, LECTURES, PLACEHOLDER_COURSES, box, byId, courseColor, courseShort, entryItem, entryText, entryTopic, lecByKey, lecQuestions, root,
} from "../data";
import { HIDDEN_COURSE } from "@/api/mock";
import { filterResult } from "../filters";
import { fileHref, inline, prose } from "../markdown";
import { searchResult } from "../search";
import { openLecture, select, showTab, useStore } from "../store";
import type { Entry, ItemEntry, KeyPointEntry, Lecture, TopicEntry } from "@/api/types";
import { uniq } from "../util";
import { BoxChips, Html, InReader, ItemRow, Rich, Section, TopicBlock, onRichClick } from "./Html";
import { Question } from "./Question";

/** A keyword on a lecture card. */
interface CardTopic {
  label: string;
  sec: number;          // section index, -1 when the lecture has no sections
  boxes: string[];      // boxes with material in it
  explained?: boolean;  // a key-point paragraph covers the section
  planned?: boolean;    // a box listed in lectures.txt with no material yet
}

const explainsSection = (l: Lecture, i: number): boolean => l.entries.some((e) => e.k === "kp" && e.s === i);

/** Keywords = the lecture's sections (its main topics), each with the boxes explained in it.
 *  Lectures without sections: their exam topics, then planned boxes. */
function cardTopics(l: Lecture): CardTopic[] {
  if (l.sections.length) {
    return l.sections.map((sec, i) => ({
      label: sec.title, sec: i, explained: explainsSection(l, i),
      boxes: uniq(l.entries.filter((e) => e.s === i).map((e) => e.box)),
    }));
  }
  const byLabel = new Map<string, CardTopic>();
  for (const e of l.entries) {
    const label = e.k === "topic" ? entryTopic(e).title : box(e.box).label;
    const t = byLabel.get(label);
    if (t) t.boxes.push(e.box); else byLabel.set(label, { label, sec: -1, boxes: [e.box] });
  }
  const out = [...byLabel.values()];
  for (const id of l.boxes) {
    if (byId.has(id) && !l.entries.some((e) => e.box === id)) out.push({ label: box(id).label, sec: -1, boxes: [id], planned: true });
  }
  return out;
}
const TOPICS = new Map(LECTURES.map((l) => [l.key, cardTopics(l)]));

function cardMeta(l: Lecture): string {
  const nq = lecQuestions(l).length;
  const secs = l.sections;
  const explained = secs.length
    ? `${secs.filter((_s, i) => explainsSection(l, i)).length}/${secs.length} topics explained`
    : (() => { const n = l.entries.filter((e) => e.k === "kp").length; return n ? `${n} explained` : ""; })();
  const exercises = l.entries.some((e) => e.k === "topic" && entryTopic(e).items.some((i) => i.t === "exercise"));
  const upcoming = !l.file && !!l.no;
  return [upcoming ? "no slides yet" : "", explained, exercises ? "📝" : "", nq ? `${nq} ❓` : "", l.links.length ? "🧪" : ""].filter(Boolean).join(" · ");
}

const LectureCard = memo(function LectureCard({ l, selected, boxId, match, hit }: {
  l: Lecture; selected: boolean; boxId: string; match: boolean; hit: Set<string> | null;
}) {
  const topics = TOPICS.get(l.key) ?? [];
  const linked = boxId !== root.id && topics.some((t) => t.boxes.includes(boxId));
  const cls = ["lec-card", !l.file && l.no ? "upcoming" : "", l.no ? "" : "other", selected ? "selected" : "", linked ? "linked" : "", match ? "match" : ""];
  return (
    <li className={cls.filter(Boolean).join(" ")} tabIndex={0} role="button"
      onClick={() => openLecture(l.key)}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLecture(l.key); } }}>
      <div className="lec-head"><span className="lec-no">{l.no || "…"}</span><span className="lec-t">{l.title}</span></div>
      <div className="lec-meta">{cardMeta(l)}</div>
      {topics.length > 0 && (
        <div className="lec-boxes">
          {topics.map((t, i) => {
            const names = t.boxes.map((id) => box(id).label).join(", ");
            const title = t.explained === false ? `Not explained yet${names ? ` (exercises/questions: ${names})` : ""}` : names;
            const c = ["lec-box", t.explained === false ? "empty" : "", t.boxes.includes(boxId) ? "sel" : "", hit && !t.boxes.some((id) => hit.has(id)) ? "dim" : ""];
            const open = (e: MouseEvent) => {
              e.stopPropagation();
              if (t.planned) select(t.boxes[0]!, { center: false }); else openLecture(l.key, { sec: t.sec });
            };
            return <span key={i} className={c.filter(Boolean).join(" ")} title={title} onClick={open} dangerouslySetInnerHTML={{ __html: inline(t.label) }} />;
          })}
        </div>
      )}
    </li>
  );
});

export function Lectures() {
  const view = useStore((s) => s.view);
  const tab = useStore((s) => s.lecTab);
  const lectureKey = useStore((s) => s.lectureKey);
  const selectedId = useStore((s) => s.selectedId);
  const question = useStore((s) => s.question);
  const scroll = useStore((s) => s.scroll);
  const query = useStore((s) => s.query);
  const filters = useStore((s) => s.filters);
  const rootDir = useStore((s) => s.root);
  const vault = useStore((s) => s.vault);
  const readerRef = useRef<HTMLElement>(null);
  const tocRef = useRef<HTMLOListElement>(null);

  // Software Engineering (mocked) right after "All courses", then the courses with lectures,
  // then the ones that get their material later (shown empty).
  const se = PLACEHOLDER_COURSES.filter((c) => c.id === HIDDEN_COURSE);
  const courses = [
    ...se,
    ...COURSES.filter((c) => LECTURES.some((l) => l.course === c.id)),
    ...PLACEHOLDER_COURSES.filter((c) => c.id !== HIDDEN_COURSE),
  ];
  const all = tab === "all";
  const matches = searchResult(query).lectures;
  const { active, hit } = filterResult(filters);
  const lec = lectureKey ? lecByKey.get(lectureKey) : undefined;
  const q = question?.lecKey ? question : null;
  const content = useMemo(() => (lec ? <LectureReader l={lec} /> : null), [lec, rootDir, vault]);

  useLayoutEffect(() => {
    const el = readerRef.current;
    if (!el || scroll?.target !== "reader") return;
    el.scrollTop = scroll.top;
    const target = scroll.sec != null && scroll.sec >= 0 ? el.querySelector(`#lec-s-${scroll.sec}`) : null;
    if (target) { target.classList.add("flash"); target.scrollIntoView({ block: "start" }); }
  }, [scroll]);
  useLayoutEffect(() => {
    tocRef.current?.querySelector(".toc-lec.selected")?.scrollIntoView({ block: "nearest" });
  }, [lectureKey, tab]);

  return (
    <div className={`lectures${all ? "" : " reading"}${matches ? " searching" : ""}`} id="lectures" hidden={view !== "lectures"}>
      <nav className="lec-tabs" role="tablist" aria-label="Courses">
        <button role="tab" aria-selected={all} onClick={() => showTab("all")}>All courses</button>
        {courses.map((c) => (
          <button key={c.id} role="tab" className={c.id} style={{ "--g": courseColor(c.id) } as CSSProperties} aria-selected={tab === c.id} onClick={() => showTab(c.id)}><i className="cdot" />{c.title}</button>
        ))}
        <span className="lec-legend">🧪 interactive figures · <i className="lg-dashed">dashed</i> = not explained yet</span>
      </nav>
      <div className="lec-grid" hidden={!all}>
        {courses.map((c) => (
          <section key={c.id} className={`lec-col ${c.id}`} style={{ "--g": courseColor(c.id) } as CSSProperties}>
            <h3><i className="cdot" />{c.title}</h3>
            <ol className="lec-list">
              {LECTURES.filter((l) => l.course === c.id).map((l) => (
                <LectureCard key={l.key} l={l} selected={l.key === lectureKey} boxId={selectedId} match={!!matches?.has(l.key)} hit={active ? hit : null} />
              ))}
            </ol>
            {!LECTURES.some((l) => l.course === c.id) && <p className="lec-empty muted">No lectures yet.</p>}
          </section>
        ))}
      </div>
      <div className="lec-split">
        <ol className="lec-toc" ref={tocRef}>
          {!all && !LECTURES.some((l) => l.course === tab) && <li className="lec-empty muted">No lectures yet.</li>}
          {!all && LECTURES.filter((l) => l.course === tab).map((l) => (
            <li key={l.key}>
              <button className={["toc-lec", !l.file && l.no ? "upcoming" : "", l.key === lectureKey ? "selected" : "", matches?.has(l.key) ? "match" : ""].filter(Boolean).join(" ")}
                onClick={() => openLecture(l.key)}>
                <span className="lec-no">{l.no || "…"}</span><span className="lec-t">{l.title}</span>
              </button>
              {l.sections.length > 0 && (
                <ul className="toc-secs">
                  {l.sections.map((x, i) => (
                    <li key={i}><button className={explainsSection(l, i) ? undefined : "empty"} onClick={() => openLecture(l.key, { sec: i })}>{x.title}</button></li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
        <article className="reader" tabIndex={-1} ref={readerRef} onClick={onRichClick}>
          <InReader.Provider value={true}>{q ? <Question v={q} /> : content}</InReader.Provider>
        </article>
      </div>
    </div>
  );
}

// ───────── one lecture, full size ─────────
const pagesLabel = (p: number[] | null): string => (!p?.[0] ? "" : p[0] === p[1] ? `S. ${p[0]}` : `S. ${p[0]}–${p[1]}`);

function SlideLink({ l, pages, label = "" }: { l: Lecture; pages: number[] | null; label?: string }) {
  if (!l.file) return null;
  const text = label || pagesLabel(pages) || "Slides";
  const href = fileHref(l.file, pages?.[0] ?? null);
  if (href === null) return <span className="pg nolink">{text}</span>;
  return <a className="pg" href={href} target="_blank" rel="noopener">{text}</a>;
}
/** One box's part of a lecture section: its explanations, slide links, exercises and exam questions, together. */
function BoxBlock({ l, id, entries }: { l: Lecture; id: string; entries: Entry[] }) {
  const pages = entries.flatMap((e) => (e.pages?.[0] ? [e.pages[0], e.pages[1] ?? e.pages[0]] : []));
  const span = pages.length ? [Math.min(...pages), Math.max(...pages)] : null;
  const kps = entries.filter((e): e is KeyPointEntry => e.k === "kp");
  const items = entries.filter((e): e is ItemEntry => e.k === "item");
  const topics = entries.filter((e): e is TopicEntry => e.k === "topic");
  return (
    <section className="lec-block">
      <div className="lec-block-head">
        <a className="lec-block-box" href={`#${id}`} onClick={(e) => { e.preventDefault(); select(id, { center: true }); }}>{box(id).label} ›</a>
        <span className="lec-pg"><SlideLink l={l} pages={span} /></span>
      </div>
      {kps.map((e, i) => {
        const generic = /^(Key points|Overview)/.test(e.title);
        return (
          <details className="lec-kp" key={`kp${i}`} open>
            <summary><span className="lec-kt">{generic ? "Explanation" : <Html html={inline(e.title)} />}</span><span className="lec-pg"><SlideLink l={l} pages={e.pages} /></span></summary>
            <Rich html={prose(entryText(e))} />
          </details>
        );
      })}
      {items.length > 0 && (
        <ul className="links lec-items">
          {items.map((e, i) => <ItemRow key={`it${i}`} it={entryItem(e)} />)}
        </ul>
      )}
      {topics.map((e, i) => <TopicBlock key={`t${i}`} t={entryTopic(e)} />)}
    </section>
  );
}

/** Entries grouped by box, in the order the boxes first appear. */
function byBox(entries: Entry[]): [string, Entry[]][] {
  const m = new Map<string, Entry[]>();
  for (const e of entries) m.set(e.box, [...(m.get(e.box) ?? []), e]);
  return [...m];
}

function LectureReader({ l }: { l: Lecture }) {
  const secs = l.sections;
  const secHead = (i: number): ReactNode => {
    const s = secs[i]!;
    const end = secs[i + 1] ? secs[i + 1]!.page - 1 : null;
    return (
      <h4 className="lec-sec" id={`lec-s-${i}`}>
        <span>{s.title}</span><SlideLink l={l} pages={[s.page, end ?? s.page]} label={end ? `S. ${s.page}–${end}` : `S. ${s.page}–`} />
      </h4>
    );
  };
  const blocks = (entries: Entry[]): ReactNode => byBox(entries).map(([id, es]) => <BoxBlock key={id} l={l} id={id} entries={es} />);
  const unsectioned = l.entries.filter((e) => e.s == null || !secs[e.s]);
  const planned = l.boxes.filter((id) => byId.has(id) && !l.entries.some((e) => e.box === id));
  const nQ = lecQuestions(l).length;
  const sibs = LECTURES.filter((x) => x.course === l.course);
  const i = sibs.indexOf(l);
  const nav = (x: Lecture | undefined, dir: -1 | 1): ReactNode => x
    ? <button className="btn btn-small" onClick={() => openLecture(x.key)}>{dir < 0 ? "‹ " : ""}{x.no || "…"} {x.title}{dir > 0 ? " ›" : ""}</button>
    : <span />;

  return (
    <>
      <div className="crumbs">{COURSE_NAMES[l.course] ?? l.course} · {courseShort(l.course)} {l.no}</div>
      <h2>{l.no ? `${l.no} · ${l.title}` : l.title}</h2>
      <p className="type">
        {l.file ? <>📑 <SlideLink l={l} pages={null} label="Open the slides" /></> : l.no ? "No slides released yet" : "Course material whose topic has no lecture slides (yet)"}
        {nQ > 0 && ` · ${nQ} exam questions`}
      </p>
      {l.links.length > 0 && (
        <ul className="links lec-links">
          {l.links.map((x, j) => <li key={j}><span className="ico" aria-hidden="true">🧪</span><Html html={inline(x)} /></li>)}
        </ul>
      )}
      {secs.length > 0 && <p className="section-label">In slide order · one block per box: explanations, exercises &amp; exam questions</p>}
      {secs.map((_s, si) => {
        const es = l.entries.filter((e) => e.s === si);
        return (
          <div className="lec-part" key={si}>
            {secHead(si)}
            {es.length ? blocks(es) : <p className="none lec-empty">No box explains this part yet.</p>}
          </div>
        );
      })}
      {unsectioned.length > 0 && (
        <Section label={secs.length ? "Not tied to a slide" : "Boxes in this lecture · explanations, exercises & exam questions"}>
          <div className="lec-part">{blocks(unsectioned)}</div>
        </Section>
      )}
      <Section label="Planned topics">{planned.length > 0 && <BoxChips boxes={planned.map(box)} />}</Section>
      {!l.entries.length && !planned.length && <p className="none">No box links this lecture yet.</p>}
      <div className="lec-nav">{nav(sibs[i - 1], -1)}{nav(sibs[i + 1], 1)}</div>
    </>
  );
}
