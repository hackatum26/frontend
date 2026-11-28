// The map view: force-directed layout of the model tree, SVG rendering, pan & zoom.
// Depth decides a row: every box is pulled onto the horizontal band of its own depth, and bounces
// within it — pushed off overlapping siblings, pulled toward its parent's x — so the result still
// reads top-to-bottom as a tree. The level of detail decides which boxes take part — hiding a level
// contracts the whole cloud instead of leaving holes where its boxes used to sit.
import { COURSE_NAMES, RELATED, byId, courseColor, coverage, facetValue, familyColor, familyOf, roots, treeNodes } from "./data";
import { select } from "./store";
import type { Box, FilterState } from "@/api/types";
import { closest, svgEl } from "./util";

// ───────── box geometry ─────────
const NODE_W = 164;          // box width at depth 3 and deeper (labels wrap); shallower levels scale up
const PAD_X = 12;            // text padding inside a box
const DOT_STEP = 7;          // spacing of the coverage dots on the right
const LINE_H = 16;           // label line height
const PAD_Y = 9;             // vertical padding inside a box
const FONT = '550 13px ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
/** Box scale per depth, clamped at the last entry: the field root and the top-level topics read when
 *  zoomed out, and even the deepest, most numerous level is a clear 15% above the old fixed size. */
const DEPTH_SCALE = [2.2, 1.8, 1.4, 1.15];
const scaleOf = (depth: number): number => DEPTH_SCALE[Math.min(depth, DEPTH_SCALE.length - 1)]!;

// ───────── forces ─────────
const GAP = 16;              // free space kept between two boxes
const ROW_GAP = 64;          // free space kept between two rows
const ROW_K = 0.5;           // spring pulling a box onto its row's y — strong, so rows stay crisp
const LINK_K = 0.25;         // spring pulling a child's x toward its parent's x
const FAMILY_K = 0.05;       // weak extra pull toward the top-level family's x — a long-range anchor so a
                              // deep box can't drift under a different family while its chain of parent
                              // springs is still converging, which would read as nesting under the wrong box
const BRANCH_K = 0.09;       // tighter pull toward the depth-2 branch's x — keeps a branch's own depth
                              // 3+ subtree clustered, so two sibling branches don't interleave
const BRANCH_GAP = 70;       // extra collision margin between depth-3+ boxes from different branches
const BRANCH_REPEL_MULT = 3; // repulsion multiplier for the same cross-branch pairs
const REPEL = 1600;          // box ↔ box repulsion, scaled by both box sizes — the "bounce" within a row
const REL_K = 0.035, REL_REST = 520;   // weak pull between related topics
const VD = 0.55;             // share of a box's velocity kept per tick
const V_MAX = 80;            // velocity cap, so nothing can fly off
const ALPHA_DECAY = 0.022, ALPHA_MIN = 0.003;
const SETTLE_TICKS = 300;    // ticks the dev self-check runs for
const PRESETTLE_TICKS = 90;  // run synchronously before first paint, so `fit()` sees real bounds
const RESETTLE_TICKS = 40;   // run synchronously whenever a level reveals more boxes, so a crowded
                              // row doesn't sit jumbled for several real-time frames after a zoom
const K_MIN = 0.2, K_MAX = 3;

// ───────── geometry (kept apart from the data model) ─────────
interface Geo {
  node: Box;
  x: number; y: number;      // box centre — the force model works on centres, rendering offsets by w/2, h/2
  vx: number; vy: number;
  w: number; h: number;
  s: number;                 // scale for this depth
  depth: number;
  pg: Geo | null;            // parent
  fg: Geo | null;            // top-level family (null for a root/family itself) — an anchor against drift
  bg: Geo | null;            // depth-2 branch ancestor (null at depth ≤ 2) — keeps sibling branches apart
  pinned: boolean;           // the primary root stays at the origin, so the cloud cannot drift
  vis: boolean;              // taking part in the layout at the current level of detail
  lines: string[];           // wrapped label
  cov: string[];             // course ids with material (dots)
  el: SVGGElement | null;
}
const geo = new Map<Box, Geo>();
const G = (n: Box): Geo => geo.get(n)!;
let all: Geo[] = [];
let visible: Geo[] = [];
let relPairs: [Geo, Geo][] = [];
/** Row centre y per depth: rows are packed tight, by the tallest box at that depth plus ROW_GAP. */
let rowY: number[] = [];

// ───────── measure & wrap labels ─────────
// Labels are measured once at the unscaled font, so a box breaks its label the same way at every
// depth; the resulting width and height are then multiplied by the depth's scale.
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

const depthOf = (n: Box): number => { let d = 0; for (let p = n.parent; p; p = byId.get(p)?.parent ?? null) d++; return d; };

/** Box sizes and labels: once per build, because the rect is created once and only its group moves. */
function measureAll(): void {
  geo.clear();
  all = treeNodes.map((n) => {
    const cov = coverage(n);
    const depth = depthOf(n);
    const s = scaleOf(depth);
    const lines = wrap(n.label, NODE_W - PAD_X * 2 - (cov.length ? cov.length * DOT_STEP + 4 : 0));
    const g: Geo = {
      node: n, x: 0, y: 0, vx: 0, vy: 0,
      w: NODE_W * s, h: (lines.length * LINE_H + PAD_Y * 2) * s, s, depth,
      pg: null, fg: null, bg: null, pinned: n === roots[0], vis: true, lines, cov, el: null,
    };
    geo.set(n, g);
    return g;
  }).sort((a, b) => a.depth - b.depth);
  for (const g of all) {
    g.pg = g.node.parent ? geo.get(byId.get(g.node.parent)!) ?? null : null;
    const fam = familyOf(g.node);
    g.fg = fam ? geo.get(fam) ?? null : null;
    // depth-2 branch ancestor — `all` is depth-ascending, so a depth-3+ node's parent already has its
    // own `bg` resolved by the time we get here
    g.bg = g.depth <= 2 ? null : g.depth === 3 ? g.pg : (g.pg?.bg ?? null);
  }

  // row y: packed tight by the tallest box at each depth, plus ROW_GAP
  const rowH: number[] = [];
  for (const g of all) rowH[g.depth] = Math.max(rowH[g.depth] ?? 0, g.h);
  rowY = [0];
  for (let d = 1; d < rowH.length; d++) rowY[d] = rowY[d - 1]! + (rowH[d - 1] ?? 0) / 2 + ROW_GAP + (rowH[d] ?? 0) / 2;
  for (const g of all) g.y = rowY[g.depth]!;

  relPairs = RELATED.map((r) => [geo.get(byId.get(r.from)!), geo.get(byId.get(r.to)!)] as [Geo, Geo])
    .filter(([a, b]) => !!a && !!b);
}

/** Starting x positions: a left-to-right DFS; a leaf claims one slot, an internal node centres over its
 *  own children once they're placed (the classic simple tree layout — not leaf-weighted, so one giant
 *  child can't drag its parent far from the other). y is already fixed to its row by measureAll.
 *  Deterministic (no randomness), and close enough to a settled state that the sim converges fast. */
function seed(): void {
  const unit = NODE_W + GAP;
  const place = (g: Geo, x0: number): number => {
    g.vx = 0; g.vy = 0;
    if (!g.node.children.length) { g.x = x0 + unit / 2; return x0 + unit; }
    let cx = x0;
    for (const c of g.node.children) cx = place(G(c), cx);
    const first = G(g.node.children[0]!), last = G(g.node.children.at(-1)!);
    g.x = (first.x + last.x) / 2;
    return cx;
  };
  let cursor = 0;
  for (const r of roots) cursor = place(G(r), cursor);
  const shift = -G(roots[0]!).x;
  for (const g of all) g.x += shift;
}

// ───────── the simulation ─────────
const sim = { alpha: 0 };

function tick(): void {
  const a = sim.alpha, vs = visible;
  // every visible pair pushes apart; 94 boxes is ~4.4k pairs, so no quadtree needed
  for (let i = 0; i < vs.length; i++) {
    const g = vs[i]!;
    for (let j = i + 1; j < vs.length; j++) {
      const o = vs[j]!;
      let dx = o.x - g.x, dy = o.y - g.y;
      let d2 = dx * dx + dy * dy;
      if (d2 < 1) { dx = (i + j) % 2 ? 1 : -1; dy = 0.7; d2 = dx * dx + dy * dy; }  // coincident: nudge, no randomness
      const crossBranch = g.bg && o.bg && g.bg !== o.bg;
      const f = REPEL * g.s * o.s * a / d2 * (crossBranch ? BRANCH_REPEL_MULT : 1);
      g.vx -= dx * f; g.vy -= dy * f;
      o.vx += dx * f; o.vy += dy * f;
    }
  }
  for (const g of vs) {
    const pg = g.pg;
    if (pg?.vis) { // horizontal spring to the parent's x, the heavier (bigger) end moving less
      const dx = g.x - pg.x, m = g.s + pg.s, f = dx * LINK_K * a;
      g.vx -= f * (pg.s / m); pg.vx += f * (g.s / m);
    }
    if (g.fg?.vis) g.vx -= (g.x - g.fg.x) * FAMILY_K * a; // long-range anchor to the family's column
    if (g.bg?.vis) g.vx -= (g.x - g.bg.x) * BRANCH_K * a; // tighter anchor to the branch's column
    g.vy += (rowY[g.depth]! - g.y) * ROW_K * a; // snap onto its own row
  }
  for (const [ga, gb] of relPairs) {
    if (!ga.vis || !gb.vis) continue;
    const dx = gb.x - ga.x, dy = gb.y - ga.y, d = Math.hypot(dx, dy) || 1;
    if (d <= REL_REST) continue;
    const f = (d - REL_REST) / d * REL_K * a / 2;
    ga.vx += dx * f; ga.vy += dy * f;
    gb.vx -= dx * f; gb.vy -= dy * f;
  }
  for (const g of vs) {
    if (g.pinned) { g.vx = 0; g.vy = 0; continue; }
    g.vx *= VD; g.vy *= VD;
    const v = Math.hypot(g.vx, g.vy);
    if (v > V_MAX) { g.vx *= V_MAX / v; g.vy *= V_MAX / v; }
    g.x += g.vx; g.y += g.vy;
  }
  separate(); separate(); separate();   // a hard constraint, not a force: boxes must not overlap even once cold
  measureBounds();
}

/** Push overlapping boxes apart along the axis they overlap least. */
function separate(): void {
  const vs = visible;
  for (let i = 0; i < vs.length; i++) {
    const g = vs[i]!;
    for (let j = i + 1; j < vs.length; j++) {
      const o = vs[j]!;
      const extra = g.bg && o.bg && g.bg !== o.bg ? BRANCH_GAP : 0;
      const ox = (g.w + o.w) / 2 + GAP + extra - Math.abs(o.x - g.x);
      if (ox <= 0) continue;
      const oy = (g.h + o.h) / 2 + GAP - Math.abs(o.y - g.y);
      if (oy <= 0) continue;
      const wg = g.pinned ? 0 : o.pinned ? 1 : 0.5, wo = 1 - wg;
      if (ox < oy) {
        const sx = Math.sign(o.x - g.x) || 1;
        g.x -= sx * ox * wg; o.x += sx * ox * wo;
      } else {
        const sy = Math.sign(o.y - g.y) || 1;
        g.y -= sy * oy * wg; o.y += sy * oy * wo;
      }
    }
  }
}

/** Reheat the simulation and make sure the frame loop is running. */
export function heat(a = 1): void {
  sim.alpha = Math.max(sim.alpha, a);
  if (!raf && !paused && vp) raf = requestAnimationFrame(frame);
}

/** Advance the simulation `n` ticks, cooling `alpha` each step. Shared by the live frame loop, the
 *  synchronous pre-settle before first paint, and the dev self-check. */
function runTicks(n: number): void {
  for (let i = 0; i < n; i++) { sim.alpha += (0 - sim.alpha) * ALPHA_DECAY; tick(); }
}

let raf = 0, paused = false;
function frame(): void {
  raf = 0;
  if (sim.alpha < ALPHA_MIN) return;
  runTicks(1);
  draw();
  raf = requestAnimationFrame(frame);
}

/** The map stays in the DOM with `display: none` behind the other views: stop burning frames there. */
export function pauseMap(p: boolean): void {
  paused = p;
  if (p) { cancelAnimationFrame(raf); raf = 0; } else heat(0.3);
}

/** Dev self-check: settle a copy of the layout and assert it is finite and overlap-free. Restores
 *  both the positions and `bounds` afterward, so it never leaves the real view out of sync. */
function settleCheck(): void {
  const saved = all.map((g) => [g.x, g.y, g.vx, g.vy] as const);
  const boundsSave = bounds;
  const a0 = sim.alpha;
  sim.alpha = 1;
  runTicks(SETTLE_TICKS);
  const bad = visible.find((g) => !Number.isFinite(g.x) || !Number.isFinite(g.y));
  if (bad) console.error("map: non-finite position for", bad.node.id);
  for (let i = 0; i < visible.length; i++) {
    for (let j = i + 1; j < visible.length; j++) {
      const g = visible[i]!, o = visible[j]!;
      const ox = (g.w + o.w) / 2 - Math.abs(o.x - g.x), oy = (g.h + o.h) / 2 - Math.abs(o.y - g.y);
      if (ox > 1 && oy > 1) console.error("map: boxes overlap after settling:", g.node.id, o.node.id, { ox, oy });
    }
  }
  all.forEach((g, i) => { [g.x, g.y, g.vx, g.vy] = saved[i]! as unknown as [number, number, number, number]; });
  bounds = boundsSave;
  sim.alpha = a0;
}

// ───────── rendering ─────────
let svg: SVGSVGElement;
let vp: SVGGElement;
let edgeLayer: SVGGElement, relLayer: SVGGElement, nodeLayer: SVGGElement, labelLayer: SVGGElement;
const nodeEls = new Map<string, SVGGElement>();
const tagbars = new Map<string, SVGGElement>();
let bounds = { x: 0, y: 0, w: 1, h: 1 };

type Anchor = { x: number; y: number; nx: number; ny: number };
/** Where the line towards `to` leaves `g`'s border, plus that border's outward normal. */
function anchor(g: Geo, to: { x: number; y: number }): Anchor {
  const dx = to.x - g.x, dy = to.y - g.y;
  return Math.abs(dx) * g.h > Math.abs(dy) * g.w
    ? { x: g.x + Math.sign(dx) * (g.w / 2 + 2), y: g.y, nx: Math.sign(dx), ny: 0 }
    : { x: g.x, y: g.y + Math.sign(dy) * (g.h / 2 + 2), nx: 0, ny: Math.sign(dy) };
}

/** Parent → child edges: border to border, bowed a little so edges to nearby siblings stay apart. */
function renderEdges(): void {
  for (const g of all) {
    if (!g.vis) continue;
    for (const c of g.node.children) {
      const cg = G(c);
      if (!cg.vis) continue;
      const p1 = anchor(g, cg), p2 = anchor(cg, g);
      const dx = p2.x - p1.x, dy = p2.y - p1.y;
      const mx = (p1.x + p2.x) / 2 - dy * 0.08, my = (p1.y + p2.y) / 2 + dx * 0.08;
      svgEl("path", {
        d: `M${p1.x.toFixed(1)},${p1.y.toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`,
        class: "edge", "marker-end": "url(#arrow)",
      }, edgeLayer);
    }
  }
}

/** Dotted "related" edges: box edge → box edge, bowed curve with an optional label. */
function renderRelated(): void {
  for (const r of RELATED) {
    const a = byId.get(r.from), b = byId.get(r.to);
    if (!a || !b) continue;
    const ga = geo.get(a), gb = geo.get(b);
    if (!ga?.vis || !gb?.vis) continue;
    // boxes almost on top of each other: route out to the right so curve and label don't cover them
    const sameColumn = Math.abs(ga.x - gb.x) < (ga.w + gb.w) / 2;
    const p1: Anchor = sameColumn ? { x: ga.x + ga.w / 2 + 2, y: ga.y, nx: 1, ny: 0 } : anchor(ga, gb);
    const p2: Anchor = sameColumn ? { x: gb.x + gb.w / 2 + 2, y: gb.y, nx: 1, ny: 0 } : anchor(gb, ga);
    const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const k = sameColumn ? 24 + dist * 0.25 : Math.max(40, dist * 0.3);
    const c1 = { x: p1.x + p1.nx * k, y: p1.y + p1.ny * k }, c2 = { x: p2.x + p2.nx * k, y: p2.y + p2.ny * k };
    const ids = { "data-a": a.id, "data-b": b.id };
    const active = selectedNow === a.id || selectedNow === b.id;
    const cls = (base: string) => (active ? `${base} active` : base);
    svgEl("path", {
      d: `M${p1.x.toFixed(1)},${p1.y.toFixed(1)} C${c1.x.toFixed(1)},${c1.y.toFixed(1)} ${c2.x.toFixed(1)},${c2.y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`,
      class: cls("edge-related"), "marker-end": "url(#arrow-dotted)", ...ids,
    }, relLayer);
    if (r.label) {
      // point on the bezier at t = 0.5
      const lx = (p1.x + 3 * c1.x + 3 * c2.x + p2.x) / 8, ly = (p1.y + 3 * c1.y + 3 * c2.y + p2.y) / 8;
      const pos = sameColumn ? { x: lx + 6, y: ly + 4, "text-anchor": "start" } : { x: lx, y: ly - 4, "text-anchor": "middle" };
      svgEl("text", { ...pos, class: cls("edge-label"), ...ids }, labelLayer).textContent = r.label;
    }
  }
}

function renderNodes(): void {
  for (const g of all) {
    const n = g.node, s = g.s;
    const cls = ["node", roots.includes(n) ? "is-root" : "", n.kind === "category" ? "category" : ""].filter(Boolean).join(" ");
    const el = svgEl("g", {
      class: cls, style: `--g:${familyColor(n)};--s:${s}`,
      transform: `translate(${g.x - g.w / 2},${g.y - g.h / 2})`,
      tabindex: 0, role: "button", "aria-label": n.label, "data-id": n.id, "data-depth": g.depth,
    }, nodeLayer);
    const rx = (n.kind === "category" ? 17 : 8) * s;
    svgEl("rect", { class: "box", width: g.w, height: g.h, rx, ry: rx }, el);
    tagbars.set(n.id, svgEl("g", { class: "tagbar" }, el));
    const text = svgEl("text", { class: "label", x: PAD_X * s, y: (PAD_Y + LINE_H - 4) * s }, el);
    g.lines.forEach((line, i) => { svgEl("tspan", { x: PAD_X * s, dy: i ? LINE_H * s : 0 }, text).textContent = line; });
    // coverage dots, right-aligned, in course order
    g.cov.forEach((c, i) => svgEl("circle", {
      class: "cov-dot", style: `--g:${courseColor(c)}`,
      cx: g.w - 9 * s - (g.cov.length - 1 - i) * DOT_STEP * s, cy: g.h / 2, r: 3 * s,
    }, el));
    svgEl("title", {}, el).textContent = (n.type ? `${n.label}: ${n.type}` : n.label) +
      (g.cov.length ? `\nCourses: ${g.cov.map((c) => COURSE_NAMES[c]).join(", ")}` : "");
    g.el = el;
    nodeEls.set(n.id, el);
  }
}

/** One frame: move the boxes (persistent elements, so their classes survive) and redraw the edges. */
function draw(): void {
  for (const g of all) g.el?.setAttribute("transform", `translate(${(g.x - g.w / 2).toFixed(1)},${(g.y - g.h / 2).toFixed(1)})`);
  edgeLayer.textContent = ""; relLayer.textContent = ""; labelLayer.textContent = "";
  renderEdges();
  renderRelated();
}

function measureBounds(): void {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const g of visible) {
    x0 = Math.min(x0, g.x - g.w / 2); y0 = Math.min(y0, g.y - g.h / 2);
    x1 = Math.max(x1, g.x + g.w / 2); y1 = Math.max(y1, g.y + g.h / 2);
  }
  if (!Number.isFinite(x0)) return;
  bounds = { x: x0 - 30, y: y0 - 30, w: x1 - x0 + 60, h: y1 - y0 + 60 };
}

/** Lay out the tree and draw it into `svgRoot` / its viewport group (once, from MapView). */
export function buildMap(svgRoot: SVGSVGElement, viewport: SVGGElement): void {
  svg = svgRoot; vp = viewport;
  measureAll();
  seed();
  vp.textContent = "";
  nodeEls.clear(); tagbars.clear();
  [edgeLayer, relLayer, nodeLayer, labelLayer] = [0, 1, 2, 3].map(() => svgEl("g", {}, vp)) as [SVGGElement, SVGGElement, SVGGElement, SVGGElement];
  renderNodes();            // elements must exist before setLevel toggles .lod-hidden on them
  setLevel(level, true);
  sim.alpha = 1;
  runTicks(PRESETTLE_TICKS); // settle before the first paint, so there's no pop and `fit()` sees real bounds
  if (import.meta.env.DEV) settleCheck();
  draw();
  heat(sim.alpha); // keep cooling from here — don't reheat to full after the pre-settle above
}

// ───────── state shown on the map ─────────
let selectedNow = "";
export function markSelection(id: string, linked: Set<string>): void {
  selectedNow = id;
  for (const [nid, el] of nodeEls) { el.classList.toggle("selected", nid === id); el.classList.toggle("linked", linked.has(nid)); }
  // the related edges are rebuilt every frame, so they read `selectedNow` themselves
  for (const e of vp.querySelectorAll<SVGElement>(".edge-related, .edge-label")) {
    e.classList.toggle("active", e.dataset.a === id || e.dataset.b === id);
  }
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
  for (const g of all) {
    const bar = tagbars.get(g.node.id);
    if (!bar) continue;
    bar.textContent = "";
    if (!facetId) continue;
    const vals = (g.node.tags[facetId] ?? []).map((v) => facetValue.get(`${facetId}:${v}`)).filter((v) => !!v);
    if (!vals.length) continue;
    const top = 5 * g.s, h = (g.h - 2 * top) / vals.length;
    vals.forEach((fv, i) => svgEl("rect", {
      x: 4 * g.s, y: top + i * h, width: 5 * g.s, height: Math.max(1, h - (i < vals.length - 1 ? 1 : 0)), rx: 1.5 * g.s,
      style: `fill:${fv.color}`,
    }, bar));
  }
}

// ───────── level of detail ─────────
// k at which depth 2, 3, 4, 5 join the layout; depth 0-1 (roots, top-level families) always show,
// deep zoom shows all. Hidden boxes take part in no force, so a level collapses the cloud instead
// of leaving a hole where its boxes used to sit.
const LOD_THRESHOLDS = [0.4, 0.65, 1.0, 1.4];
const HYST = 0.92;           // a level is kept until k drops this far below the threshold that opened it
let level = 1;

function levelFor(k: number, cur: number): number {
  let d = 1;
  for (const t of LOD_THRESHOLDS) { if (k >= (d < cur ? t * HYST : t)) d++; else break; }
  return d > LOD_THRESHOLDS.length ? Infinity : d;
}
/** Same ladder, no hysteresis: a pure function of k, used to converge `fit()` without the memory
 *  that makes interactive zoom sticky (which would otherwise make a cold fit() land anywhere). */
function plainLevelFor(k: number): number {
  let d = 1;
  for (const t of LOD_THRESHOLDS) { if (k >= t) d++; else break; }
  return d > LOD_THRESHOLDS.length ? Infinity : d;
}
/** The discrete levels `fit()` can land on, in order — lets it step one at a time instead of
 *  jumping straight to whatever a first, possibly wild, k implies and overshooting past the level
 *  whose bounds that k is actually consistent with. */
const LEVELS = [1, 2, 3, 4, Infinity];
/** k at which a box of this depth is part of the layout. */
const kForDepth = (depth: number): number => (depth < 2 ? 0 : LOD_THRESHOLDS[depth - 2] ?? LOD_THRESHOLDS.at(-1)!);

function setLevel(max: number, force = false): void {
  if (max === level && !force) return;
  const grew = max === Infinity || max > level;
  level = max;
  visible = [];
  for (const g of all) {
    g.vis = g.depth <= max;
    if (g.vis) visible.push(g);
    g.el?.classList.toggle("lod-hidden", !g.vis);
  }
  measureBounds();
  if (grew) { sim.alpha = Math.max(sim.alpha, 1); runTicks(RESETTLE_TICKS); }
  heat(0.7);
}
const updateLOD = (): void => setLevel(levelFor(view.k, level));

// ───────── pan & zoom ─────────
const view = { x: 0, y: 0, k: 1 };
const renderView = (): void => { vp.setAttribute("transform", `translate(${view.x},${view.y}) scale(${view.k})`); };
const applyView = (): void => { renderView(); updateLOD(); };
function svgSize(): { w: number; h: number } { const r = svg?.getBoundingClientRect(); return { w: r?.width ?? 0, h: r?.height ?? 0 }; }

/** Fit the visible boxes on screen. k depends on the level's bounds and the level depends on k, so a
 *  cold fit steps one level at a time toward wherever that settles: jumping straight to the first
 *  guess (as a naive two-pass fit would) can overshoot past the level whose own bounds that guess is
 *  actually consistent with, and land on two mutually-inconsistent answers forever (seen in practice:
 *  a tiny 3-box bounds computes k=1.1, which wants depth 4, whose huge bounds computes k=0.2, which
 *  wants depth 1 again — the view ends up at k=0.2 showing the original 3 boxes, tiny and adrift).
 *  Never call this from a routine zoom/pan — k drives the level here, which would fight the live,
 *  hysteretic LOD system below. */
export function fit(): void {
  if (!vp) return;
  const { w, h } = svgSize();
  if (!w || !h) return; // hidden
  for (let pass = 0; pass <= LEVELS.length; pass++) {
    view.k = Math.max(K_MIN, Math.min(w / bounds.w, h / bounds.h, 1.1));
    view.x = (w - bounds.w * view.k) / 2 - bounds.x * view.k;
    view.y = (h - bounds.h * view.k) / 2 - bounds.y * view.k;
    renderView();
    const want = plainLevelFor(view.k);
    if (want === level) break;
    const i = LEVELS.indexOf(level), wi = LEVELS.indexOf(want);
    setLevel(LEVELS[i + Math.sign(wi - i)]!);
  }
  updateLOD(); // reconcile the live (hysteretic) LOD state with wherever this settled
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

/** Pan to a box unless it is fully on screen already, zooming in far enough that it is drawn at all. */
export function reveal(n: Box, minK = 0.9): void {
  const g = geo.get(n);
  if (!g || !vp) return;
  const { w, h } = svgSize();
  if (!w || !h) return;
  const need = Math.min(K_MAX, Math.max(minK, kForDepth(g.depth)));
  if (view.k < need) { view.k = need; applyView(); }
  const sx = (g.x - g.w / 2) * view.k + view.x, sy = (g.y - g.h / 2) * view.k + view.y;
  if (g.vis && sx > 0 && sy > 0 && sx + g.w * view.k < w && sy + g.h * view.k < h) return;
  view.x = w / 2 - g.x * view.k;
  view.y = h / 2 - g.y * view.k;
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
  return () => { ac.abort(); cancelAnimationFrame(raf); raf = 0; };
}
