// The data model: boxes, their relations, course material and lectures, all derived once from MAP_DATA.
import type {
  Box, Course, CourseMaterial, RawLecture, Entry, Item, ItemEntry, KeyPointEntry, Lecture, QuestionItem, Questions, Topic, TopicEntry,
} from "@/api/types";
import { getQuestions } from "@/api/client";
import { HIDDEN_COURSE, HIDDEN_COURSE_TITLE } from "@/api/mock";
import { pushTo, uniq } from "./util";

const DATA = window.MAP_DATA;
export let QUESTIONS: Questions | null = window.QUESTIONS ?? null;
/** questions.json is 1.3 MB, so it is fetched on the first question opened, not at boot. */
export async function ensureQuestions(): Promise<void> {
  if (!QUESTIONS) QUESTIONS = await getQuestions();
}
export const RELATED = DATA.related ?? [];
/** A topic is starred when its questions come from at least this many different old exams. */
export const STAR_MIN_EXAMS = DATA.starMinExams ?? 5;
export const isStarred = (t: Topic): boolean => (t.exams ?? 0) >= STAR_MIN_EXAMS;

// ───────── palette ─────────
const PALETTE = 9; // --t1 … --t9 in style.css
const tone = (i: number): string => `var(--t${(((i % PALETTE) + PALETTE) % PALETTE) + 1})`;

// ───────── courses ─────────
export const COURSES = DATA.courses ?? [];
export const COURSE_NAMES: Record<string, string> = Object.fromEntries(COURSES.map((c) => [c.id, c.title]));
/** A course's own abbreviation, else its id upper-cased ("i2dl" → "I2DL"). */
export const courseShort = (id: string): string => COURSES.find((c) => c.id === id)?.short ?? id.toUpperCase();
/**
 * Courses shown in the lectures view although the data has no lectures for them.
 * Software Engineering comes first (right after "All courses") and gets mocked lectures (MOCK_LECTURES).
 */
export const PLACEHOLDER_COURSES: Course[] = [
  { id: HIDDEN_COURSE, title: HIDDEN_COURSE_TITLE },
  { id: "hg", title: "Human Genomics" },
].filter((c) => !COURSES.some((x) => x.id === c.id));
const courseColorOf = new Map([...COURSES, ...PLACEHOLDER_COURSES].map((c, i) => [c.id, tone(i)]));
export const courseColor = (id: string): string => courseColorOf.get(id) ?? "var(--mm-muted)";
/** Every course an upload accepts, including ones without data yet. */
export const UPLOAD_COURSES = DATA.uploadCourses ?? COURSES;

// ───────── tags ─────────
/** The shared tag vocabulary (data/tags.json), falling back to a field's own embedded facets for older generated files. */
export const FACETS = window.TAGS?.facets ?? DATA.facets ?? [];
/** "task:image" → label and colour of that tag */
export const facetValue = new Map<string, { label: string; color: string }>();
for (const f of FACETS) f.values.forEach((v, i) => facetValue.set(`${f.id}:${v.id}`, { label: v.label, color: tone(i) }));

// ───────── boxes ─────────
export const byId = new Map<string, Box>(DATA.nodes.map((n) => [n.id, {
  ...n, children: [], tags: n.tags ?? {}, uses: n.uses ?? [], sections: n.sections ?? [], courses: n.courses ?? {},
}]));

/** The box with this id (for ids that scripts/build.ts has validated). */
export function box(id: string): Box {
  const n = byId.get(id);
  if (!n) throw new Error(`Unknown box "${id}"`);
  return n;
}

/** Registry values that also have their own box: the tag opens that box's page instead of just filtering. */
export const tagBoxes = new Map<string, string>(); // box id → facet id
for (const f of FACETS) for (const v of f.values) if (byId.has(v.id)) tagBoxes.set(v.id, f.id);

export const isConcept = (n: Box): boolean => n.view === "concepts";

/** Top-level boxes of the concept view (Math & Inference, Optimization, …). */
export const conceptGroups: Box[] = [];
/** Top-level boxes of the tree view: usually one Field, but several draw as independent trees in the same map. */
export const roots: Box[] = [];
for (const n of byId.values()) {
  if (n.parent) {
    const p = byId.get(n.parent);
    if (p) p.children.push(n); else console.warn("Unknown parent", n.parent, "for", n.id);
  } else if (isConcept(n)) {
    conceptGroups.push(n);
  } else {
    roots.push(n);
  }
}
if (!roots.length) throw new Error("MAP_DATA has no root box");
/** The primary field's root (document title, default selection, breadcrumb "home"). */
export const root: Box = roots[0];
/** Boxes of the model tree (map rows). */
export const treeNodes = [...byId.values()].filter((n) => !isConcept(n));

export function ancestors(n: Box): Box[] {
  const out: Box[] = [];
  for (let p = n.parent ? byId.get(n.parent) : undefined; p; p = p.parent ? byId.get(p.parent) : undefined) out.unshift(p);
  return out;
}

// ───────── families ─────────
/** Every root's own children (Classical Methods, Neural Networks, …): declaration order sets their colours. */
export const FAMILIES: Box[] = roots.flatMap((r) => r.children);
/** The family a box belongs to: the root's child it descends from, or its own concept root. Null for a root itself. */
export function familyOf(n: Box): Box | null {
  if (roots.includes(n)) return null;
  const chain = [...ancestors(n), n].filter((b) => !roots.includes(b));
  return chain[0] ?? null;
}
const familyColorOf = new Map(FAMILIES.map((f, i) => [f.id, tone(f.tone ? f.tone - 1 : i)]));
/** A box's colour: by family, or the fixed concept / root colour for those structural kinds. */
export function familyColor(n: Box): string {
  if (roots.includes(n)) return "var(--root)";
  if (isConcept(n)) return "var(--con)";
  const f = familyOf(n);
  return (f && familyColorOf.get(f.id)) ?? "var(--mm-muted)";
}

/** Degrees to rotate a box's family hue by, so sibling branches read as separate colours instead of
 *  one flat family colour: each ancestor step from the family down to this box nudges the hue by
 *  its index among ITS OWN siblings, by a fixed gap per neighbour. The nudge is the same size at
 *  every depth — halving it per level (the obvious first approach) makes it vanish a few levels
 *  down, so the deepest, most crowded rows end up back at one flat colour — and a soft cap
 *  (tanh) keeps a long chain of always-first/always-last siblings from spinning past a recognisably
 *  family-coloured range instead of cutting their contribution off. A child always builds on its
 *  parent's own sum, so retinting is automatic: there is nothing to update when the tree changes,
 *  the shift is just read off the live parent chain. */
const SIBLING_STEP = 14;  // degrees between two adjacent siblings — the gap that has to stay visible
const LEVEL_SPAN = 60;    // widest a single sibling group may span, so a big group can't lap the wheel
const MAX_SHIFT = 50;     // soft cap on the total rotation, however deep or lopsided the branch
export function hueShift(n: Box): number {
  const f = familyOf(n);
  if (!f || n === f) return 0;
  let raw = 0;
  for (const step of [...ancestors(n), n].filter((b) => b !== f && !roots.includes(b))) {
    const parent = step.parent ? byId.get(step.parent)! : f;
    const sibs = parent.children;
    if (sibs.length < 2) continue;
    // fixing the gap between neighbours (rather than the group's total width) is what keeps the
    // separation legible: dividing a fixed span among many siblings shrinks the gap until a wide
    // group reads as one flat colour again
    const stepDeg = Math.min(SIBLING_STEP, LEVEL_SPAN / (sibs.length - 1));
    raw += (sibs.indexOf(step) - (sibs.length - 1) / 2) * stepDeg;
  }
  return Math.round(MAX_SHIFT * Math.tanh(raw / MAX_SHIFT) * 10) / 10;
}

// ───────── tag usage ─────────
/** "task:image" → number of tree boxes carrying that tag, so the selector can hide values this field doesn't use. */
export const tagCount = new Map<string, number>();
for (const f of FACETS) for (const v of f.values) tagCount.set(`${f.id}:${v.id}`, treeNodes.filter((n) => (n.tags[f.id] ?? []).includes(v.id)).length);

// ───────── "uses" ─────────
const inheritedCache = new Map<Box, Map<string, Box>>();
/** Concepts a box gets from its family (e.g. every neural network uses backprop): concept id → ancestor. */
export function inheritedUses(n: Box): Map<string, Box> {
  let m = inheritedCache.get(n);
  if (!m) {
    m = new Map();
    for (const a of ancestors(n)) for (const u of a.uses) if (!m.has(u)) m.set(u, a);
    for (const u of n.uses) m.delete(u);
    inheritedCache.set(n, m);
  }
  return m;
}
/** concept id → boxes listing it in `uses` */
export const usedBy = new Map<string, Box[]>();
/** concept id → tree boxes that inherit it from their family */
export const usedViaFamily = new Map<string, Box[]>();
for (const n of byId.values()) for (const u of n.uses) pushTo(usedBy, u, n);
for (const n of treeNodes) for (const u of inheritedUses(n).keys()) pushTo(usedViaFamily, u, n);

// ───────── course material ─────────
export const courseItems = (c: CourseMaterial): Item[] => [...c.items, ...c.topics.flatMap((t) => t.items)];
export const itemsOf = (n: Box): Item[] => Object.values(n.courses).flatMap(courseItems);

export const isQuestion = (i: Item): i is QuestionItem => i.t === "question";
/** "ml:B17" */
export const qKey = (q: QuestionItem): string => `${q.course}:${q.qid}`;
export const questionsOf = (n: Box): QuestionItem[] => itemsOf(n).filter(isQuestion);

export const qOwner = new Map<string, Box>();
export const qItem = new Map<string, QuestionItem>();
for (const n of byId.values()) for (const q of questionsOf(n)) { qOwner.set(qKey(q), n); qItem.set(qKey(q), q); }

/** "Title · 📄 exam ref · 📄 …" → its title and exam references */
export function splitQuestion(md: string): { title: string; exam: string } {
  const [title = "", ...rest] = md.split(" · 📄 ");
  return { title, exam: rest.join(" · 📄 ") };
}

/** Courses with material on this box (the coloured dots), in course order. */
export const coverage = (n: Box): string[] =>
  COURSES.map((c) => c.id).filter((c) => n.courses[c] && courseItems(n.courses[c]).some((i) => i.t !== "pending"));

// ───────── lectures ─────────
/** Mocked Software Engineering lectures for the lectures view (titles only, no material yet). */
const MOCK_SE_TITLES = [
  "Introduction to Software Engineering",
  "Requirements Engineering",
  "Software Development Lifecycle",
  "Object-Oriented Design & SOLID",
  "Design Patterns",
  "Software Architecture",
  "Version Control with Git",
  "Testing",
  "Agile & Scrum",
  "CI/CD & DevOps",
];
const MOCK_LECTURES: RawLecture[] = (DATA.lectures ?? []).some((l) => l.course === HIDDEN_COURSE)
  ? []
  : MOCK_SE_TITLES.map((title, i) => ({
      course: HIDDEN_COURSE, no: String(i + 1), title, file: null, boxes: [], links: [], sections: [], entries: [],
    }));
export const LECTURES: Lecture[] = [...(DATA.lectures ?? []), ...MOCK_LECTURES].map((l) => ({ ...l, key: `${l.course}/${l.no || "other"}` }));
export const lecByKey = new Map(LECTURES.map((l) => [l.key, l]));

/** "### " subsections of a section: [[title, text], …], the text before the first heading under "". Mirrors scripts/build.ts. */
export function subsections(md: string): [string, string][] {
  const parts = (md || "").split(/^### +(.+?)\s*$/m);
  const out: [string, string][] = [["", parts[0] ?? ""]];
  for (let i = 1; i < parts.length; i += 2) out.push([parts[i] ?? "", parts[i + 1] ?? ""]);
  return out;
}

export function entryText(e: KeyPointEntry): string {
  const n = box(e.box);
  return e.sec < 0 ? n.body : subsections(n.sections[e.sec]?.md ?? "")[e.sub]?.[1] ?? "";
}
export const entryTopic = (e: TopicEntry) => box(e.box).courses[e.course].topics[e.topic];
export const entryItem = (e: ItemEntry) => box(e.box).courses[e.course].items[e.item];
const entryItems = (e: Entry): Item[] => (e.k === "topic" ? entryTopic(e).items : e.k === "item" ? [entryItem(e)] : []);

export const lecQuestions = (l: Lecture): string[] => uniq(l.entries.flatMap(entryItems).filter(isQuestion).map(qKey));
export const lecBoxes = (l: Lecture): string[] => uniq([...l.entries.map((e) => e.box), ...l.boxes]).filter((id) => byId.has(id));

/** box id → lectures explaining or exercising it */
export const boxLectures = new Map<string, Lecture[]>();
for (const l of LECTURES) for (const id of uniq(l.entries.map((e) => e.box))) pushTo(boxLectures, id, l);

/** box id → keys of the lectures covering it (the lecture filter) */
export const boxLecKeys = new Map<string, string[]>();
for (const l of LECTURES) for (const id of lecBoxes(l)) pushTo(boxLecKeys, id, l.key);
