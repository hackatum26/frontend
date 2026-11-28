// HTML produced by the Markdown helpers (inline / prose / renderRich), and the pieces the panel and the lecture reader share.
import { createContext, createElement, useContext, useLayoutEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { byId, isQuestion, isStarred, qKey, splitQuestion, STAR_MIN_EXAMS } from "../data";
import { glossify } from "../glossary";
import { inline, prose } from "../markdown";
import { currentLecture, openQuestion, select } from "../store";
import type { Box, Item, Topic } from "@/api/types";

/** Inline HTML from inline(): `<Html html={inline(md)} />`. React leaves the DOM alone while the string is unchanged. */
export function Html({ html, as = "span", className }: { html: string; as?: string; className?: string }) {
  return createElement(as, { className, dangerouslySetInnerHTML: { __html: html } });
}

/** A block of rendered Markdown (class "rich"): glossary terms get underlined after each render. */
export function Rich({ html, className = "", hiddenWhen = false }: { html: string; className?: string; hiddenWhen?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (ref.current) glossify(ref.current); }, [html]);
  return <div ref={ref} className={`${className} rich`.trim()} hidden={hiddenWhen} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Box links inside rendered Markdown (<a data-goto>, from [[id]]) open the box. */
export function onRichClick(e: MouseEvent): void {
  const a = e.target instanceof Element ? e.target.closest<HTMLElement>("a[data-goto]") : null;
  if (!a?.dataset.goto) return;
  e.preventDefault();
  select(a.dataset.goto, { center: true });
}

/** True inside the lecture reader: questions step through the open lecture. */
export const InReader = createContext(false);

export const Section = ({ label, children }: { label: string; children: ReactNode }) =>
  children ? <><p className="section-label">{label}</p>{children}</> : null;

export const Star = ({ t }: { t: Topic }) =>
  isStarred(t) ? <> <span className="star" title={`Asked in ${t.exams} different old exams (⭐ = at least ${STAR_MIN_EXAMS})`}>⭐</span></> : null;

const ICONS: Record<string, string> = {
  slides: "📑", notes: "📘", exercise: "📝", solution: "✅", exam: "📄", notebook: "💻",
  question: "❓", pending: "📅", info: "ℹ️", mapping: "🗺️", text: "•",
};

export function ItemRow({ it }: { it: Item }) {
  const inReader = useContext(InReader);
  if (isQuestion(it)) {
    const { title, exam } = splitQuestion(it.md);
    const stanford = it.course === "i2dl" && it.qid.startsWith("S") ? <><span className="tag">CS230</span> </> : null;
    const open = () => openQuestion(qKey(it), { lec: inReader ? currentLecture() : null });
    return (
      <li className="q">
        <span className="qid-col">{it.qid}</span>
        <span>
          <button className="qlink" onClick={open}><Html html={inline(title)} /></button>
          {exam ? <span className="exam">{stanford}📄 <Html html={inline(exam)} /></span> : stanford}
        </span>
      </li>
    );
  }
  const cls = it.t === "pending" || it.t === "info" ? it.t : "";
  return <li><span className="ico" aria-hidden="true">{ICONS[it.t] ?? "•"}</span><Html className={cls || undefined} html={inline(it.md)} /></li>;
}

export const ItemList = ({ items, className = "links" }: { items: Item[]; className?: string }) =>
  items.length ? <ul className={className}>{items.map((it, i) => <ItemRow key={i} it={it} />)}</ul> : null;

/** A collapsible course topic: its material, then its exam questions. `boxId`: name the box it comes from. */
export function TopicBlock({ t, open = false, boxId = "", id }: { t: Topic; open?: boolean; boxId?: string; id?: string }) {
  const qs = t.items.filter(isQuestion);
  const other = t.items.filter((i) => !isQuestion(i));
  const meta = [qs.length ? `${qs.length} ❓` : "", other.some((i) => i.t === "exercise") ? "📝" : ""].filter(Boolean).join(" ");
  return (
    <details className="topic" id={id} open={open}>
      <summary>
        <span className="t-title"><Html html={inline(t.title)} /><Star t={t} />{boxId && <> <small className="t-box">· {byId.get(boxId)?.label}</small></>}</span>
        <span className="t-meta">{meta}</span>
      </summary>
      {t.about && <Rich className="t-about" html={prose(t.about)} />}
      <ItemList items={other} />
      <ItemList items={qs} className="links qs" />
      {boxId && <p className="t-open"><BoxChip id={boxId} /></p>}
    </details>
  );
}

export function Chips({ list }: { list: { n: Box; note?: string | undefined }[] }) {
  if (!list.length) return null;
  return (
    <div className="chips">
      {list.map(({ n, note }, i) => (
        <button key={`${n.id}-${i}`} className="chip" onClick={() => select(n.id, { center: true })}>
          {n.label}{note && <> <small>· {note}</small></>}
        </button>
      ))}
    </div>
  );
}
export const BoxChips = ({ boxes }: { boxes: Box[] }) => <Chips list={boxes.map((n) => ({ n }))} />;
export const BoxChip = ({ id }: { id: string }) => (
  <button className="chip chip-small" title="Open the box" onClick={() => select(id, { center: true })}>{byId.get(id)?.label} ›</button>
);
