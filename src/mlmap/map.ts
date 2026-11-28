// The map view: org-chart layout of the model tree, SVG rendering, pan & zoom.
import { COURSE_NAMES, RELATED, byId, courseColor, coverage, facetValue, familyColor, isConcept, roots, treeNodes } from "./data";
import { select } from "./store";
import type { Box, FilterState } from "@/api/types";
import { closest, svgEl } from "./util";

// ───────── layout constants ─────────
const NODE_W = 164;          // fixed box width (labels wrap)
const PAD_X = 12;            // text padding inside a box
const DOT_STEP = 7;          // spacing of the coverage dots on the right
const LINE_H = 16;           // label line height
const PAD_Y = 9;             // vertical padding inside a box
const LEVEL_GAP = 46;        // vertical gap parent → children
const STACK_GAP = 10;        // vertical gap between stacked boxes
const STACK_INDENT = 26;     // indentation per level in a stacked list
const STACK_TRUNK = 10;      // x offset of the trunk line inside a parent box
const COMPACT_MAX = 6;       // subtrees with ≤ this many descendants become indented lists
const COL_MAX_H = 540;       // max height of one column of stacked lists
const SLOT_GAP = 24;         // horizontal gap between sibling subtrees
const GROUP_GAP = 48;        // horizontal gap between top-level categories
const CORNER = 6;            // corner radius of tree edges
const FONT = '550 13px ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
const K_MIN = 0.2, K_MAX = 3;

// ───────── geometry (kept apart from the data model) ─────────
/** A column of compact subtrees drawn as indented lists under one parent. */
interface Column { items: Box[]; h: number; w: number; trunkX: number }
type Slot = { w: number; col: Column } | { w: number; node: Box };
interface Geo {
  x: number; y: number; w: number; h: number;
  depth: number;
  lines: string[];       // wrapped label
  cov: string[];         // course ids with material (dots)
  size: number;          // boxes in the subtree
  compact: boolean;      // drawn as an indented list
  stackW: number; stackH: number;       // size as an indented list
  subW: number; childrenW: number;      // width of the spread-out subtree / of its children
  columns: Column[];
  slots: Slot[];
}
const geo = new Map<Box, Geo>();
const G = (n: Box): Geo => geo.get(n)!;

// ───────── measure & wrap labels ─────────
const ctx = document.createElement("canvas").getContext("2d")!;
ctx.font = FONT;
const measure = (t: string): number => Math.ceil(ctx.measureText(t).width);

function wrap(text: string, maxW: number): string[] {
  const lines: string[] = [];
  let cur = "";
  for (const word of text.split(" ")) {
    const next = cur ? `${cur} ${word}` : word;
    if (cur && measure(next) > maxW) { lines.push(cur); cur = word; } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

// ───────── org-chart layout (top → bottom) ─────────
// Small subtrees ("compact": ≤ COMPACT_MAX descendants, no categories) are drawn as indented lists.
// A parent packs its compact children into columns of limited height; bigger subtrees spread out sideways.
function prep(n: Box, depth: number): Geo {
  const cov = coverage(n);
  const lines = wrap(n.label, NODE_W - PAD_X * 2 - (cov.length ? cov.length * DOT_STEP + 4 : 0));
  const kids = n.children.map((c) => prep(c, depth + 1));
  const size = 1 + kids.reduce((s, k) => s + k.size, 0);
  const g: Geo = {
    x: 0, y: 0, w: NODE_W, h: lines.length * LINE_H + PAD_Y * 2, depth, lines, cov, size,
    compact: n.kind !== "category" && kids.every((k) => k.compact) && size - 1 <= COMPACT_MAX,
    stackW: 0, stackH: 0, subW: NODE_W, childrenW: 0, columns: [], slots: [],
  };
  geo.set(n, g);
  return g;
}

function stackDims(n: Box): Geo {
  const g = G(n);
  g.stackH = g.h; g.stackW = NODE_W;
  for (const c of n.children) {
    const cg = stackDims(c);
    g.stackH += STACK_GAP + cg.stackH;
    g.stackW = Math.max(g.stackW, STACK_INDENT + cg.stackW);
  }
  return g;
}

const gapFor = (g: Geo): number => (g.depth === 0 ? GROUP_GAP : SLOT_GAP);

function plan(n: Box): void {
  const g = G(n);
  if (g.compact) { stackDims(n); return; }
  const inner: Box[] = [];
  let col: Column | null = null;
  for (const c of n.children) {
    plan(c);
    const cg = G(c);
    if (!cg.compact) { inner.push(c); continue; }
    if (col && col.h + STACK_GAP + cg.stackH <= COL_MAX_H) col.h += STACK_GAP + cg.stackH;
    else g.columns.push((col = { items: [], h: cg.stackH, w: 0, trunkX: 0 }));
    col.items.push(c);
    col.w = Math.max(col.w, cg.stackW);
  }
  g.slots = [
    ...g.columns.map((cl) => ({ col: cl, w: STACK_INDENT + cl.w })),
    ...inner.map((c) => ({ node: c, w: G(c).subW })),
  ];
  g.childrenW = g.slots.reduce((s, sl) => s + sl.w, 0) + Math.max(0, g.slots.length - 1) * gapFor(g);
  g.subW = Math.max(NODE_W, g.childrenW);
}

function placeStack(n: Box, x: number, y: number): void {
  const g = G(n);
  g.x = x; g.y = y;
  let cy = y + g.h + STACK_GAP;
  for (const c of n.children) { placeStack(c, x + STACK_INDENT, cy); cy += G(c).stackH + STACK_GAP; }
}

function place(n: Box, x0: number, y: number): void {
  const g = G(n);
  g.y = y;
  g.x = x0 + (g.subW - NODE_W) / 2;
  const cy = y + g.h + LEVEL_GAP;
  let cx = x0 + (g.subW - g.childrenW) / 2;
  g.slots.forEach((sl, i) => {
    if (i) cx += gapFor(g);
    if ("col" in sl) {
      sl.col.trunkX = cx + 2;
      let iy = cy;
      for (const item of sl.col.items) { placeStack(item, cx + STACK_INDENT, iy); iy += G(item).stackH + STACK_GAP; }
    } else {
      place(sl.node, cx, cy);
    }
    cx += sl.w;
  });
}

/** Each root (usually one Field, but several draw as independent trees) gets its own subtree, side by side. */
function layout(): void {
  geo.clear();
  let x = 0;
  for (const r of roots) {
    prep(r, 0);
    plan(r);
    place(r, x, 0);
    x += G(r).subW + GROUP_GAP;
  }
}

// ───────── rendering ─────────
let svg: SVGSVGElement;
let vp: SVGGElement;
const nodeEls = new Map<string, SVGGElement>();
const tagbars = new Map<string, SVGGElement>();
let bounds = { x: 0, y: 0, w: 1, h: 1 };

function renderEdges(layer: SVGGElement): void {
  const R = CORNER;
  // down the trunk at x = tx, then right into the box
  const elbow = (tx: number, x2: number, y2: number) => `V${y2 - R} Q${tx},${y2} ${tx + R},${y2} H${x2}`;
  // from the parent's centre px along the bus at busY over to tx
  const bus = (px: number, busY: number, tx: number) => {
    const dir = Math.sign(tx - px);
    return dir === 0 ? "" : `V${busY - R} Q${px},${busY} ${px + dir * R},${busY} H${tx - dir * R} Q${tx},${busY} ${tx},${busY + R} `;
  };
  const edge = (d: string, depth: number) => svgEl("path", { d, class: "edge", "marker-end": "url(#arrow)", "data-depth": depth }, layer);

  for (const n of treeNodes) {
    if (!n.children.length) continue;
    const g = G(n);
    if (g.compact) { // indented list: trunk down the left side of the parent box
      const tx = g.x + STACK_TRUNK;
      for (const c of n.children) { const cg = G(c); edge(`M${tx},${g.y + g.h} ${elbow(tx, cg.x - 2, cg.y + cg.h / 2)}`, cg.depth); }
      continue;
    }
    const px = g.x + g.w / 2, py = g.y + g.h, busY = py + LEVEL_GAP / 2;
    for (const sl of g.slots) {
      if ("col" in sl) {
        const tx = sl.col.trunkX;
        for (const item of sl.col.items) { const ig = G(item); edge(`M${px},${py} ${bus(px, busY, tx)}${elbow(tx, ig.x - 2, ig.y + ig.h / 2)}`, ig.depth); }
      } else {
        const cg = G(sl.node);
        edge(`M${px},${py} ${bus(px, busY, cg.x + cg.w / 2)}V${cg.y - 2}`, cg.depth);
      }
    }
  }
}

/** Dotted "related" edges: box edge → box edge, bowed curve with an optional label. */
function renderRelated(lines: SVGGElement, labels: SVGGElement): void {
  type Anchor = { x: number; y: number; nx: number; ny: number };
  const centre = (g: Geo) => ({ x: g.x + g.w / 2, y: g.y + g.h / 2 });
  function anchor(g: Geo, toward: { x: number; y: number }): Anchor {
    const c = centre(g), dx = toward.x - c.x, dy = toward.y - c.y;
    return Math.abs(dx) * g.h > Math.abs(dy) * g.w
      ? { x: c.x + Math.sign(dx) * (g.w / 2 + 2), y: c.y, nx: Math.sign(dx), ny: 0 }
      : { x: c.x, y: c.y + Math.sign(dy) * (g.h / 2 + 2), nx: 0, ny: Math.sign(dy) };
  }
  for (const r of RELATED) {
    const a = byId.get(r.from), b = byId.get(r.to);
    if (!a || !b || !geo.has(a) || !geo.has(b)) continue;
    const ga = G(a), gb = G(b), ac = centre(ga), bc = centre(gb);
    // boxes in the same column: route out to the right so curve and label don't cover the boxes
    const sameColumn = Math.abs(ac.x - bc.x) < NODE_W;
    const p1: Anchor = sameColumn ? { x: ga.x + ga.w + 2, y: ac.y, nx: 1, ny: 0 } : anchor(ga, bc);
    const p2: Anchor = sameColumn ? { x: gb.x + gb.w + 2, y: bc.y, nx: 1, ny: 0 } : anchor(gb, ac);
    const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const k = sameColumn ? 24 + dist * 0.25 : Math.max(40, dist * 0.3);
    const c1 = { x: p1.x + p1.nx * k, y: p1.y + p1.ny * k }, c2 = { x: p2.x + p2.nx * k, y: p2.y + p2.ny * k };
    const ids = { "data-a": a.id, "data-b": b.id, "data-depth": Math.max(ga.depth, gb.depth) };
    svgEl("path", { d: `M${p1.x},${p1.y} C${c1.x},${c1.y} ${c2.x},${c2.y} ${p2.x},${p2.y}`, class: "edge-related", "marker-end": "url(#arrow-dotted)", ...ids }, lines);
    if (r.label) {
      // point on the bezier at t = 0.5
      const lx = (p1.x + 3 * c1.x + 3 * c2.x + p2.x) / 8, ly = (p1.y + 3 * c1.y + 3 * c2.y + p2.y) / 8;
      const pos = sameColumn ? { x: lx + 6, y: ly + 4, "text-anchor": "start" } : { x: lx, y: ly - 4, "text-anchor": "middle" };
      svgEl("text", { ...pos, class: "edge-label", ...ids }, labels).textContent = r.label;
    }
  }
}

function renderNodes(layer: SVGGElement): void {
  for (const n of treeNodes) {
    const g = G(n);
    const cls = ["node", roots.includes(n) ? "is-root" : isConcept(n) ? "is-concept" : "", n.kind === "category" ? "category" : ""].filter(Boolean).join(" ");
    const el = svgEl("g", {
      class: cls, style: `--g:${familyColor(n)}`,
      transform: `translate(${g.x},${g.y})`, tabindex: 0, role: "button", "aria-label": n.label, "data-id": n.id, "data-depth": g.depth,
    }, layer);
    const rx = n.kind === "category" ? 17 : 8;
    svgEl("rect", { class: "box", width: g.w, height: g.h, rx, ry: rx }, el);
    tagbars.set(n.id, svgEl("g", { class: "tagbar" }, el));
    const text = svgEl("text", { class: "label", x: PAD_X, y: PAD_Y + LINE_H - 4 }, el);
    g.lines.forEach((line, i) => { svgEl("tspan", { x: PAD_X, dy: i ? LINE_H : 0 }, text).textContent = line; });
    // coverage dots, right-aligned, in course order
    g.cov.forEach((c, i) => svgEl("circle", { class: "cov-dot", style: `--g:${courseColor(c)}`, cx: g.w - 9 - (g.cov.length - 1 - i) * DOT_STEP, cy: g.h / 2, r: 3 }, el));
    svgEl("title", {}, el).textContent = (n.type ? `${n.label}: ${n.type}` : n.label) +
      (g.cov.length ? `\nCourses: ${g.cov.map((c) => COURSE_NAMES[c]).join(", ")}` : "");
    nodeEls.set(n.id, el);
  }
}

/** Lay out the tree and draw it into `svgRoot` / its viewport group (once, from MapView). */
export function buildMap(svgRoot: SVGSVGElement, viewport: SVGGElement): void {
  svg = svgRoot; vp = viewport;
  layout();
  vp.textContent = "";
  nodeEls.clear(); tagbars.clear();
  const [edges, related, nodes, labels] = [0, 1, 2, 3].map(() => svgEl("g", {}, vp));
  renderEdges(edges!);
  renderRelated(related!, labels!);
  renderNodes(nodes!);
  let maxX = 0, maxY = 0;
  for (const n of treeNodes) { const g = G(n); maxX = Math.max(maxX, g.x + g.w); maxY = Math.max(maxY, g.y + g.h); }
  bounds = { x: -30, y: -30, w: maxX + 60, h: maxY + 60 };
}

// ───────── state shown on the map ─────────
export function markSelection(id: string, linked: Set<string>): void {
  for (const [nid, el] of nodeEls) { el.classList.toggle("selected", nid === id); el.classList.toggle("linked", linked.has(nid)); }
  vp.querySelectorAll<SVGElement>(".edge-related, .edge-label").forEach((e) =>
    e.classList.toggle("active", e.dataset.a === id || e.dataset.b === id));
}

/** `hits` = null when there is no search. */
export function markSearch(hits: Set<string> | null): void {
  svg.classList.toggle("searching", !!hits);
  for (const [id, el] of nodeEls) el.classList.toggle("match", !!hits?.has(id));
}

export function markFilter(states: Map<string, FilterState>, active: boolean): void {
  svg.classList.toggle("filtering", active);
  for (const [id, el] of nodeEls) {
    const s = states.get(id) ?? "";
    el.classList.toggle("ghost", s === "ghost");
    el.classList.toggle("dim", s === "dim");
  }
}

/** Coloured tag bars on the left edge of each box (colour by facet); null = colour by family. */
export function paintTags(facetId: string | null): void {
  svg.classList.toggle("color-facet", !!facetId);
  for (const n of treeNodes) {
    const bar = tagbars.get(n.id);
    if (!bar) continue;
    bar.textContent = "";
    if (!facetId) continue;
    const vals = (n.tags[facetId] ?? []).map((v) => facetValue.get(`${facetId}:${v}`)).filter((v) => !!v);
    if (!vals.length) continue;
    const top = 5, h = (G(n).h - 2 * top) / vals.length;
    vals.forEach((fv, i) => svgEl("rect", {
      x: 4, y: top + i * h, width: 5, height: Math.max(1, h - (i < vals.length - 1 ? 1 : 0)), rx: 1.5, style: `fill:${fv.color}`,
    }, bar));
  }
}

// ───────── level of detail ─────────
// k at which depth 2, 3, 4, 5 become visible; depth 0-1 (roots, top-level families) always show, deep zoom shows all.
const LOD_THRESHOLDS = [0.4, 0.65, 1.0, 1.4];
function maxVisibleDepth(k: number): number {
  if (k >= LOD_THRESHOLDS.at(-1)!) return Infinity;
  let d = 1;
  for (const t of LOD_THRESHOLDS) { if (k >= t) d++; else break; }
  return d;
}
function updateLOD(): void {
  const maxDepth = maxVisibleDepth(view.k);
  vp.querySelectorAll<SVGElement>("[data-depth]").forEach((el) => {
    el.classList.toggle("lod-hidden", Number(el.dataset.depth) > maxDepth);
  });
}

// ───────── pan & zoom ─────────
const view = { x: 0, y: 0, k: 1 };
const applyView = (): void => {
  vp.setAttribute("transform", `translate(${view.x},${view.y}) scale(${view.k})`);
  updateLOD();
};
function svgSize(): { w: number; h: number } { const r = svg?.getBoundingClientRect(); return { w: r?.width ?? 0, h: r?.height ?? 0 }; }

export function fit(): void {
  if (!vp) return;
  const { w, h } = svgSize();
  if (!w || !h) return; // hidden
  view.k = Math.max(K_MIN, Math.min(w / bounds.w, h / bounds.h, 1.1));
  view.x = (w - bounds.w * view.k) / 2 - bounds.x * view.k;
  view.y = (h - bounds.h * view.k) / 2 - bounds.y * view.k;
  applyView();
}

function zoomAt(px: number, py: number, factor: number): void {
  const k = Math.min(K_MAX, Math.max(K_MIN, view.k * factor));
  const f = k / view.k;
  view.x = px - (px - view.x) * f;
  view.y = py - (py - view.y) * f;
  view.k = k;
  applyView();
}
/** Zoom around the centre of the map. */
export function zoomBy(factor: number): void { if (!vp) return; const { w, h } = svgSize(); zoomAt(w / 2, h / 2, factor); }

/** Pan to a box unless it is fully on screen already. */
export function reveal(n: Box, minK = 0.9): void {
  const g = geo.get(n);
  if (!g || !nodeEls.has(n.id)) return;
  const { w, h } = svgSize();
  if (!w || !h) return;
  const sx = g.x * view.k + view.x, sy = g.y * view.k + view.y;
  if (sx > 0 && sy > 0 && sx + g.w * view.k < w && sy + g.h * view.k < h) return;
  if (view.k < minK) view.k = minK;
  view.x = w / 2 - (g.x + g.w / 2) * view.k;
  view.y = h / 2 - (g.y + g.h / 2) * view.k;
  applyView();
}

/** Pan, zoom and click handling; returns a cleanup function. */
export function initMap(): () => void {
  const ac = new AbortController();
  const opts = { signal: ac.signal };
  svg.addEventListener("wheel", (e) => {
    e.preventDefault();
    const r = svg.getBoundingClientRect();
    const px = e.clientX - r.left, py = e.clientY - r.top;
    const mouseWheel = e.deltaMode !== 0 || (e.deltaX === 0 && Number.isInteger(e.deltaY) && Math.abs(e.deltaY) >= 50);
    if (e.ctrlKey || e.metaKey) zoomAt(px, py, Math.exp(-e.deltaY * 0.01));          // trackpad pinch or cmd+scroll
    else if (mouseWheel) zoomAt(px, py, Math.exp(-Math.sign(e.deltaY) * 0.15));     // classic mouse wheel
    else { view.x -= e.deltaX; view.y -= e.deltaY; applyView(); }                    // two-finger scroll → pan
  }, { passive: false, signal: ac.signal });

  const pointers = new Map<number, { x: number; y: number }>();
  let drag: { sx: number; sy: number; vx: number; vy: number; moved: boolean; target: SVGElement | null } | null = null;
  let pinch: { d: number; k: number } | null = null;
  const spread = () => { const [p1, p2] = [...pointers.values()]; return { p1: p1!, p2: p2!, d: Math.hypot(p1!.x - p2!.x, p1!.y - p2!.y) }; };

  svg.addEventListener("pointerdown", (e) => {
    svg.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) drag = { sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y, moved: false, target: closest<SVGElement>(e, ".node") };
    else if (pointers.size === 2) { pinch = { d: spread().d, k: view.k }; drag = null; }
  }, opts);
  svg.addEventListener("pointermove", (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pointers.size === 2) {
      const { p1, p2, d } = spread();
      const r = svg.getBoundingClientRect();
      zoomAt((p1.x + p2.x) / 2 - r.left, (p1.y + p2.y) / 2 - r.top, (pinch.k * d / pinch.d) / view.k);
    } else if (drag) {
      const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (!drag.moved && Math.hypot(dx, dy) > 4) { drag.moved = true; svg.classList.add("dragging"); }
      if (drag.moved) { view.x = drag.vx + dx; view.y = drag.vy + dy; applyView(); }
    }
  }, opts);
  const endPointer = (e: PointerEvent) => {
    if (drag && !drag.moved && drag.target?.dataset.id && e.type === "pointerup") select(drag.target.dataset.id, { center: false });
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    if (pointers.size === 0) { drag = null; svg.classList.remove("dragging"); }
  };
  svg.addEventListener("pointerup", endPointer, opts);
  svg.addEventListener("pointercancel", endPointer, opts);

  svg.addEventListener("keydown", (e) => {
    const g = closest<SVGElement>(e, ".node");
    if (g?.dataset.id && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); select(g.dataset.id, { center: false }); }
  }, opts);
  return () => ac.abort();
}
