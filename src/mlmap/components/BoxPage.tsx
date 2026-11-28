// A box, full size on top of the current view: its overview, or an exam question opened from it.
import { useLayoutEffect, useMemo, useRef, type CSSProperties, type MouseEvent } from "react";
import {
  COURSES, COURSE_NAMES, FACETS, RELATED, ancestors, boxLectures, byId, courseColor, courseItems, courseShort, facetValue, familyColor, familyOf,
  inheritedUses, isConcept, isQuestion, lecByKey, root, roots, tagBoxes, treeNodes, usedBy, usedViaFamily, box,
} from "../data";
import { focusGlossaryEntry } from "../glossary";
import { inline, prose } from "../markdown";
import { backTarget, goBack, openLecture, select, setFilter, setView, useStore } from "../store";
import type { Box, CourseMaterial } from "@/api/types";
import { isDefined } from "../util";
import { BoxChips, Chips, Html, ItemList, Rich, Section, TopicBlock, onRichClick } from "./Html";
import { Question } from "./Question";

const VIEW_NAMES: Record<string, string> = { map: "Map", lectures: "Lectures" };

export function BoxPage() {
  const page = useStore((s) => s.page);
  const question = useStore((s) => s.question);
  const scroll = useStore((s) => s.scroll);
  const target = useStore(backTarget);
  const view = useStore((s) => s.view);
  const lectureKey = useStore((s) => s.lectureKey);
  // file and Obsidian links depend on these settings
  const rootDir = useStore((s) => s.root);
  const vault = useStore((s) => s.vault);
  const ref = useRef<HTMLElement>(null);
  const q = question && !question.lecKey ? question : null;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || scroll?.target !== "page") return;
    el.scrollTop = scroll.top;
    if (scroll.term) focusGlossaryEntry(el, scroll.term);
  }, [scroll]);

  const overview = useMemo(() => (page ? <BoxOverview n={box(page)} /> : null), [page, rootDir, vault]);
  if (!page) return null;

  // the back button names where it leads
  const lec = lectureKey ? lecByKey.get(lectureKey) : undefined;
  const backLabel = target
    ? byId.get(target)?.label
    : view === "lectures" && lec ? `${courseShort(lec.course)} ${lec.no}`.trim() || lec.title : VIEW_NAMES[view];

  return (
    <article className="reader box-page" tabIndex={-1} ref={ref} onClick={onRichClick} aria-live="polite">
      <div className="page-inner">
        {q ? <Question v={q} /> : (
          <>
            <div className="page-nav"><button className="btn" onClick={goBack} title="Back (Esc)">← {backLabel}</button></div>
            {overview}
          </>
        )}
      </div>
    </article>
  );
}

function CourseBlock({ k, data, openTopics }: { k: string; data: CourseMaterial; openTopics: boolean }) {
  const nq = courseItems(data).filter(isQuestion).length;
  return (
    <section className={`course ${k}`} style={{ "--g": courseColor(k) } as CSSProperties}>
      <h3>{COURSE_NAMES[k]}{nq > 0 && <> <span className="count">· {nq} exam questions</span></>}</h3>
      <ItemList items={data.items} />
      {data.topics.map((t, i) => <TopicBlock key={i} t={t} open={openTopics} />)}
    </section>
  );
}

function Tags({ n }: { n: Box }) {
  const rows = FACETS.map((f) => {
    const vals = (n.tags[f.id] ?? []).flatMap((v) => {
      const fv = facetValue.get(`${f.id}:${v}`);
      if (!fv) return [];
      const goto = tagBoxes.get(v) === f.id;
      return [
        <button key={v} className="tagpill" title={goto ? "Open concept" : "Filter by this tag"}
          onClick={() => (goto ? select(v, { center: true }) : setFilter(f.id, v, true))}>
          <i className="dot" style={{ background: fv.color }} />{fv.label}
        </button>,
      ];
    });
    return vals.length ? <div className="tagrow" key={f.id}><span className="tagrow-label">{f.label}</span><span>{vals}</span></div> : null;
  }).filter(isDefined);
  return rows.length ? <div className="tags">{rows}</div> : null;
}

const Xrefs = ({ boxes }: { boxes: Box[] }) => boxes.length ? (
  <p className="sub-note">
    {boxes.map((t, i) => <span key={t.id}>{i > 0 && ", "}<a className="xref" href={`#${t.id}`} onClick={(e) => { e.preventDefault(); select(t.id, { center: true }); }}>{t.label}</a></span>)}
  </p>
) : null;

function BoxOverview({ n }: { n: Box }) {
  const keys = COURSES.map((c) => c.id).filter((k) => n.courses[k]);
  const nTopics = keys.reduce((s, k) => s + (n.courses[k]?.topics.length ?? 0), 0);
  const inherited = [...inheritedUses(n)].flatMap(([u, from]) => { const c = byId.get(u); return c ? [{ n: c, note: from.label }] : []; });
  const related = RELATED.flatMap((r) => {
    const other = r.from === n.id ? r.to : r.to === n.id ? r.from : null;
    const o = other ? byId.get(other) : undefined;
    return o ? [{ n: o, note: r.label }] : [];
  });
  const crumbs = ancestors(n);
  const lecs = boxLectures.get(n.id) ?? [];
  const uses = n.uses.map((u) => byId.get(u)).filter(isDefined);
  const users = usedBy.get(n.id) ?? [];
  const taggedFacet = tagBoxes.get(n.id);
  const tagged = taggedFacet ? treeNodes.filter((t) => (t.tags[taggedFacet] ?? []).includes(n.id)) : [];
  const viaFamily = usedViaFamily.get(n.id) ?? [];
  const go = (id: string) => (e: MouseEvent) => { e.preventDefault(); select(id, { center: true }); };

  return (
    <>
      {crumbs.length > 0 && (
        <div className="crumbs">{crumbs.map((a, i) => <span key={a.id}>{i > 0 && " › "}<a href={`#${a.id}`} onClick={go(a.id)}>{a.label}</a></span>)}</div>
      )}
      <h2 className="box-title">{n.label}</h2>
      {n.type && <p className="type">{n.type}</p>}
      {!roots.includes(n) && (
        <span className={`group-tag${isConcept(n) ? " g-con" : ""}`} style={{ "--g": familyColor(n) } as CSSProperties}>
          {isConcept(n) ? "Concept" : familyOf(n)?.label ?? ""}
        </span>
      )}
      <Tags n={n} />
      <Section label="In the lectures">
        {lecs.length > 0 && (
          <div className="chips">
            {lecs.map((l) => (
              <button key={l.key} className={`chip lec-chip ${l.course}`} style={{ "--g": courseColor(l.course) } as CSSProperties} onClick={() => openLecture(l.key)}>
                <i className="cdot" />{courseShort(l.course)} {l.no} <small>· {l.title}</small>
              </button>
            ))}
          </div>
        )}
      </Section>
      <Rich className="desc" html={prose(n.body)} />
      {n.sections.map((s, i) => (
        <details className="extra" open key={i}>
          <summary><Html html={inline(s.title)} /></summary>
          <Rich html={prose(s.md)} />
        </details>
      ))}
      <Section label="Uses concepts">{uses.length > 0 && <BoxChips boxes={uses} />}</Section>
      <Section label="Inherited concepts">{inherited.length > 0 && <Chips list={inherited} />}</Section>
      <Section label="Exercises & exam questions">
        {keys.length > 0 && keys.map((k) => <CourseBlock key={k} k={k} data={n.courses[k]!} openTopics={nTopics === 1} />)}
      </Section>
      {!keys.length && n.kind !== "category" && <p className="none">Not covered in the linked courses yet.</p>}
      <Section label="Used by">{users.length > 0 && <BoxChips boxes={users} />}</Section>
      {taggedFacet && (
        <Section label={`Models tagged “${n.label}”`}>
          <Xrefs boxes={tagged} />
          <p><button className="btn btn-small" onClick={() => { setView("map"); setFilter(taggedFacet, n.id, true); }}>Show them on the map</button></p>
        </Section>
      )}
      {isConcept(n) && <Section label="Also used via a family">{viaFamily.length > 0 && <Xrefs boxes={viaFamily} />}</Section>}
      <Section label={isConcept(n) ? "Concepts" : "Specializations"}>{n.children.length > 0 && <BoxChips boxes={n.children} />}</Section>
      <Section label="Related">{related.length > 0 && <Chips list={related} />}</Section>
      {n === root && <Hint />}
    </>
  );
}

function Hint() {
  return (
    <p className="hint">
      Click a box to open it full size; <kbd>Esc</kbd> or the back button returns to where you were. On the map, drag to pan, scroll or pinch to zoom.{" "}
      <kbd>/</kbd> search · <kbd>F</kbd> fit.<br />
      The map shows the lineage of models. {FACETS.map((f) => f.label).join(", ")} are tags: filter and colour by them in the bar above the map.
      The <b>Lectures</b> view follows the courses lecture by lecture, with the explanations, exercises and exam questions of each (<kbd>V</kbd> switches views).<br />
      Dots on a box show which course covers it:{" "}
      {COURSES.map((c, i) => <span key={c.id}>{i > 0 && ", "}<span style={{ color: courseColor(c.id) }}>●</span> {c.title}</span>)}.<br />
      Click ❓ to open an exam question; <kbd>←</kbd> <kbd>→</kbd> step through, <kbd>A</kbd> shows the answer.<br />
      File links point to the local data folder (⚙ settings).
    </p>
  );
}
