// Search: every word must occur somewhere in a box (label, text, course material) or lecture.
import { LECTURES, byId, courseShort, entryTopic, itemsOf, lecBoxes, box } from "./data";
import type { Box, Lecture } from "@/api/types";
import { norm } from "./util";

// searchable text, built on first use
const boxText = new Map<string, string>();
const lecText = new Map<string, string>();
function textOf(n: Box): string {
  let t = boxText.get(n.id);
  if (t == null) {
    t = norm([n.label, n.type, n.body, ...n.sections.flatMap((s) => [s.title, s.md]), ...itemsOf(n).map((i) => `${i.qid ?? ""} ${i.md}`),
      ...Object.values(n.courses).flatMap((c) => c.topics.map((t) => `${t.title} ${t.about ?? ""}`))].join(" "));
    boxText.set(n.id, t);
  }
  return t;
}
function lectureText(l: Lecture): string {
  let t = lecText.get(l.key);
  if (t == null) {
    t = norm([courseShort(l.course), l.no, l.title, ...lecBoxes(l).map((id) => box(id).label), ...l.sections.map((x) => x.title),
      ...l.entries.map((e) => (e.k === "kp" ? e.title : e.k === "topic" ? entryTopic(e).title : ""))].join(" "));
    lecText.set(l.key, t);
  }
  return t;
}

export interface SearchResult {
  boxes: Set<string> | null;     // matching box ids, null when there is no search
  lectures: Set<string> | null;  // matching lecture keys
  ranked: Box[];                 // matching boxes, label matches first
}

let last: { query: string; result: SearchResult } | null = null;

export function searchResult(query: string): SearchResult {
  if (last?.query === query) return last.result;
  // "boundary" also finds "boundaries"
  const words = norm(query.trim()).split(/\s+/).filter(Boolean).map((w) => (w.length > 4 ? w.replace(/(ies|y|es|s)$/, "") : w));
  const has = (text: string) => words.every((w) => text.includes(w));
  const matches = words.length ? [...byId.values()].filter((n) => has(textOf(n))) : [];
  const inLabel = (n: Box) => (has(norm(n.label)) ? 1 : 0);
  const result: SearchResult = {
    boxes: words.length ? new Set(matches.map((n) => n.id)) : null,
    lectures: words.length ? new Set(LECTURES.filter((l) => has(lectureText(l))).map((l) => l.key)) : null,
    ranked: matches.sort((a, b) => inLabel(b) - inLabel(a)),
  };
  last = { query, result };
  return result;
}
