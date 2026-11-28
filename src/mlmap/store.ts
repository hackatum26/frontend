// App state and the actions that change it. React components read it with useStore(); the imperative
// map (map.ts) is driven from MapView's effects. Navigation (box page, lecture, question, view, URL hash) lives here.
//
// A box opens as a full-size page on top of the current view (map, concepts or lectures). Opening boxes from
// a box page stacks them; "back" walks the stack and finally returns to the view underneath, scroll kept.
import { useSyncExternalStore } from "react";
import { byId, ensureQuestions, lecByKey, lecQuestions, qKey, qOwner, questionsOf, root, LECTURES, FACETS } from "./data";
import { reveal } from "./map";
import { VIEWS, saveSettings, settings, type Settings, type View } from "./settings";
import type { Lecture } from "@/api/types";

export interface QuestionView {
  keys: string[];        // "ml:B17", the questions one can step through
  idx: number;
  scroll: number;        // scroll position of the panel / reader to return to
  nodeId: string;        // box the question belongs to
  lecKey: string | null; // opened from a lecture: step through the lecture's questions
}

/** A scroll the box page or the lecture reader applies after rendering (`seq` makes each request new). */
export interface ScrollRequest {
  target: "page" | "reader";
  top: number;
  sec?: number | null;   // reader: scroll to this lecture section
  term?: string;         // page: scroll to this glossary entry
  seq: number;
}

/** Where "back" returns to: a box page (with its scroll position), or null = the view underneath. */
export interface BackEntry { boxId: string | null; scroll: number }

export interface AppState extends Settings {
  selectedId: string;                  // highlighted in the map, matrix and lecture cards
  page: string | null;                 // box shown full size, null = the view itself
  back: BackEntry[];
  lectureKey: string | null;
  question: QuestionView | null;
  answerShown: boolean;
  filters: Record<string, string[]>;   // facet id → selected values
  query: string;
  scroll: ScrollRequest | null;
}

let state: AppState = {
  ...settings,
  selectedId: root.id, page: null, back: [], lectureKey: null, question: null, answerShown: false,
  filters: Object.fromEntries(FACETS.map((f) => [f.id, []])), query: "", scroll: null,
};
const listeners = new Set<() => void>();
const PERSISTED = Object.keys(settings) as (keyof Settings)[];
let seq = 0;

export const getState = (): AppState => state;
export function setState(patch: Partial<AppState>): void {
  state = { ...state, ...patch };
  const saved = PERSISTED.filter((k) => k in patch);
  if (saved.length) saveSettings(Object.fromEntries(saved.map((k) => [k, state[k]])));
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void): (() => void) => { listeners.add(l); return () => listeners.delete(l); };

/** Subscribe a component to one slice of the state (return state fields or other stable values). */
export function useStore<T>(sel: (s: AppState) => T): T {
  return useSyncExternalStore(subscribe, () => sel(state));
}

const scrollTo = (r: Omit<ScrollRequest, "seq">): ScrollRequest => ({ ...r, seq: ++seq });
export const currentLecture = (): Lecture | null => (state.lectureKey ? lecByKey.get(state.lectureKey) ?? null : null);

export function setHash(h: string): void {
  try { history.replaceState(null, "", h ? `#${h}` : location.pathname + location.search); } catch { /* file:// in some browsers */ }
}

/** The hash of the view underneath the box pages. */
const viewHash = (): string => (state.view === "lectures" && state.lectureKey ? `lec/${state.lectureKey}` : "");

// ───────── views ─────────
/** Switch the view; closes any open box page. */
export function setView(v: View): void {
  if (!VIEWS.includes(v)) v = "map";
  const closing = state.page !== null;
  setState({ view: v, page: null, back: [], question: state.question?.lecKey ? state.question : null });
  if (closing) setHash(viewHash());
}
export const nextView = (): View => VIEWS[(VIEWS.indexOf(state.view) + 1) % VIEWS.length]!;

// ───────── box pages ─────────
const pageScroll = (): number => document.querySelector<HTMLElement>(".box-page")?.scrollTop ?? 0;

/** Open a box full size (and highlight it in every view). From a box page, "back" returns to that page. */
export function select(id: string, { center = true, updateHash = true, term = "" } = {}): void {
  const n = byId.get(id);
  if (!n) return;
  const back = state.page === id ? state.back : [...state.back, { boxId: state.page, scroll: state.page ? pageScroll() : 0 }];
  setState({
    selectedId: id, page: id, back,
    question: state.question?.lecKey ? state.question : null, // a question open in the lecture reader stays open underneath
    scroll: scrollTo({ target: "page", top: 0, term }),
  });
  if (center && state.view === "map") reveal(n);
  if (updateHash) setHash(id);
}

/** Back: from a question to its box, from a box to the previous one, finally to the view underneath. */
export function goBack(): void {
  if (state.question && !state.question.lecKey) { closeQuestion(); return; }
  const prev = state.back.at(-1);
  if (!state.page || !prev) return;
  const back = state.back.slice(0, -1);
  if (prev.boxId) {
    setState({ page: prev.boxId, selectedId: prev.boxId, back, scroll: scrollTo({ target: "page", top: prev.scroll }) });
    setHash(prev.boxId);
  } else {
    setState({ page: null, back });
    setHash(viewHash());
  }
}

/** Where "back" leads, for the back button's label: a box id, or null for the view underneath. */
export const backTarget = (s: AppState): string | null | undefined => s.back.at(-1)?.boxId;

// ───────── filters ─────────
/** Toggle one tag; `only`: show just this tag (and colour by its facet). */
export function setFilter(facet: string, value: string, only = false): void {
  const cur = state.filters[facet];
  if (!cur) return;
  const filters = only
    ? { ...Object.fromEntries(Object.keys(state.filters).map((k) => [k, []])), [facet]: [value] }
    : { ...state.filters, [facet]: cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value] };
  setState({ filters, filtersOpen: true, ...(only ? { colorBy: facet } : {}) });
}
export const clearFilters = (): void => setState({ filters: Object.fromEntries(Object.keys(state.filters).map((k) => [k, []])) });

// ───────── lectures ─────────
/** Switch the course tab; `open`: show the course's last opened (or first) lecture. */
export function showTab(tab: string, { open = true } = {}): void {
  if (tab !== "all" && !LECTURES.some((l) => l.course === tab)) tab = "all";
  setState({ lecTab: tab });
  if (tab === "all" || !open) return;
  const cur = currentLecture();
  const l = cur?.course === tab ? cur : LECTURES.find((x) => x.course === tab && x.file) ?? LECTURES.find((x) => x.course === tab);
  if (l) openLecture(l.key);
}

export function openLecture(key: string, { updateHash = true, switchView = true, sec = null as number | null, top = 0 } = {}): void {
  const l = lecByKey.get(key);
  if (!l) return;
  if (switchView && state.view !== "lectures") setView("lectures");
  else if (switchView && state.page) setState({ page: null, back: [] });
  setState({ lecTab: l.course, lectureKey: l.key, question: null, scroll: scrollTo({ target: "reader", top, sec }) });
  if (updateHash) setHash(`lec/${l.key}`);
}

// ───────── exam questions ─────────
const scrollerOf = (lec: boolean): HTMLElement | null => document.querySelector<HTMLElement>(lec ? ".lec-split .reader" : ".box-page");

export function openQuestion(key: string, { updateHash = true, lec = null as Lecture | null } = {}): void {
  const node = qOwner.get(key);
  if (!node) return;
  const scroll = state.question?.scroll ?? scrollerOf(!!lec)?.scrollTop ?? 0;
  if (!lec && state.page !== node.id) select(node.id, { center: true, updateHash: false });
  const keys = lec ? lecQuestions(lec) : questionsOf(node).map(qKey);
  void ensureQuestions().then(() => { setState({}); }); // the full text arrives after the first open
  setState({
    question: { keys, idx: keys.indexOf(key), scroll, nodeId: node.id, lecKey: lec?.key ?? null },
    answerShown: false,
    scroll: scrollTo({ target: lec ? "reader" : "page", top: 0 }),
  });
  if (updateHash) setHash(lec ? `lec/${lec.key}/${key}` : `${node.id}/${key}`);
}

export function closeQuestion(): void {
  const v = state.question;
  if (!v) return;
  if (v.lecKey) { openLecture(v.lecKey, { switchView: false, top: v.scroll }); return; }
  setState({ question: null, scroll: scrollTo({ target: "page", top: v.scroll }) });
  setHash(v.nodeId);
}

export function stepQuestion(d: number): void {
  const v = state.question;
  const key = v?.keys[v.idx + d];
  if (v && key) openQuestion(key, { lec: v.lecKey ? lecByKey.get(v.lecKey) ?? null : null });
}

export const toggleAnswer = (): void => setState({ answerShown: !state.answerShown });

// ───────── URL ─────────
/** #<box>, #<box>/<course:qid>, #lec/<course>/<no>[/<course:qid>] */
export function route(): boolean {
  const h = decodeURIComponent(location.hash.slice(1));
  if (h.startsWith("lec/")) {
    const [, course, no, qkey] = h.split("/");
    const l = lecByKey.get(`${course}/${no}`);
    if (!l) return false;
    openLecture(l.key, { updateHash: false });
    if (qkey && qOwner.has(qkey)) openQuestion(qkey, { lec: l, updateHash: false });
    return true;
  }
  const [id = "", key] = h.split("/");
  if (key && qOwner.has(key)) { openQuestion(key, { updateHash: false }); return true; }
  if (byId.has(id)) { if (state.page !== id) select(id, { center: true, updateHash: false }); return true; }
  if (!h && state.page) setState({ page: null, back: [] });
  return false;
}
