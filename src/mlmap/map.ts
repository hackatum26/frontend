// The map view: force-directed layout of the model tree, SVG rendering, pan & zoom.
// The layout has two halves, split at STACK_FROM:
//   - Above it, each depth is a ROW. A box's y is pinned to its depth's band and never simulated, so
//     the rows stay crisp; all motion is horizontal, boxes shoving each other sideways while springs
//     pull them under their parent.
//   - At and below it, a subtree is an indented LIST, and a parent's lists are packed into columns
//     hanging under it. The deep levels hold far too many boxes for a row, and this keeps each leaf
//     cluster together instead of smeared across the canvas.
// The level of detail decides which boxes take part, and hiding a level contracts the tree rather
// than leaving holes where its boxes used to sit.
import { COURSE_NAMES, RELATED, byId, coverage, facetValue, familyColor, familyOf, roots, treeNodes } from "./data";
import { select } from "./store";
import type { Box, FilterState } from "@/api/types";
import { closest, svgEl } from "./util";

// ───────── box geometry ─────────
const NODE_W = 164;          // box width at depth 3 and deeper (labels wrap); shallower levels scale up
const PAD_X = 12;            // text padding inside a box
const LINE_H = 16;           // label line height
const PAD_Y = 9;             // vertical padding inside a box
const FONT = '550 13px ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
/** Box scale per depth, clamped at the last entry: the field root and the top-level topics read when
 *  zoomed out, and even the deepest, most numerous level is a clear 15% above the old fixed size. */
const DEPTH_SCALE = [2.6, 2.2, 1.8, 1.4, 1.15];
const NODE_SCALE = 1.4;      // global size multiplier applied on top of the per-depth scale
const scaleOf = (depth: number): number => DEPTH_SCALE[Math.min(depth, DEPTH_SCALE.length - 1)]! * NODE_SCALE;

// ───────── forces ─────────
const GAP = 16;              // base free space kept between two boxes in a row …
const GAP_PER_DEPTH = 16;    // … plus this much per level, so the crowded deep rows get room to breathe
const gapOf = (depth: number): number => GAP + depth * GAP_PER_DEPTH;
const ROW_GAP = 64;          // free space kept between two rows (y is pinned, never simulated)
// Depths 0..STACK_FROM-1 are drawn as rows. From STACK_FROM down, a subtree becomes an indented
// vertical list, and those lists are packed into columns under the depth STACK_FROM-1 box that owns
// them: the deep levels hold far too many boxes to sit side by side, and stacking keeps each leaf
// cluster together and compact instead of smearing it across one enormous row.
// While depth SPLIT_LEVEL is hidden, the top-level topics (Classical Methods, Neural Networks, …) are
// themselves stacked into columns under their field, which keeps the overview compact. Once that depth
// shows, they split back out into a row of their own, each with its own column block underneath.
const STACK_COMPACT = 3, STACK_SPLIT = 4, SPLIT_LEVEL = 4;
let STACK_FROM = STACK_COMPACT;
const STACK_GAP = 26;        // vertical gap between stacked boxes; clears the "+N" pill that hangs off a box's bottom edge
const STACK_INDENT = 26;     // indentation per level in a stacked list
const STACK_TRUNK = 10;      // x offset of the trunk line a column's items hang off
const COL_MAX_H = 760;       // a column takes more lists until it would pass this height
const COL_GAP = 46;          // horizontal gap between two columns of one parent
const REPEL_MIN_D2 = 400;    // floor on the squared x-distance in the repulsion denominator (|dx| ≥ 20)
const LINK_K = 0.25;         // spring pulling a child's x toward its parent's x
const FAMILY_K = 0.05;       // weak extra pull toward the top-level family's x — a long-range anchor so a
                              // deep box can't drift under a different family while its chain of parent
                              // springs is still converging, which would read as nesting under the wrong box
const BRANCH_K = 0.09;       // tighter pull toward the depth STACK_FROM-1 branch's x — keeps a branch's own depth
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
/** A column of indented lists drawn under one parent. */
interface Col { items: Geo[]; h: number; w: number; trunkX: number }
interface Geo {
  node: Box;
  x: number; y: number;      // box centre — the force model works on centres, rendering offsets by w/2, h/2
  vx: number;               // horizontal velocity only — y is pinned to the row
  w: number; h: number;
  s: number;                 // scale for this depth
  depth: number;
  pg: Geo | null;            // parent
  relX: number;              // target x offset from the parent, fanned out by sibling order — the spring
                              // below holds this instead of the parent's x itself, so siblings keep
                              // their left-right order instead of scrambling
  spread: number;            // width this box's currently-visible subtree needs, recomputed whenever
                              // the level of detail changes (a hidden child reserves nothing)
  stackW: number; stackH: number;  // size of this box's indented list, when it heads or sits in one
  cols: Col[];               // at depth STACK_FROM-1: its children's lists, packed into columns
  effW: number;              // horizontal footprint used for packing and sibling spacing: the box
                              // itself, its list, or its whole column block, whichever applies
  fg: Geo | null;            // top-level family (null for a root/family itself) — an anchor against drift
  bg: Geo | null;            // depth STACK_FROM-1 branch ancestor (null above that depth) — keeps sibling branches apart
  pinned: boolean;           // the primary root stays at the origin, so the cloud cannot drift
  vis: boolean;              // taking part in the layout at the current level of detail
  lines: string[];           // wrapped label
  cov: string[];             // course ids with material (dots)
  el: SVGGElement | null;
}
const geo = new Map<Box, Geo>();
const G = (n: Box): Geo => geo.get(n)!;
let all: Geo[] = [];
/** Every visible box, rows and stacks alike — used for bounds and the overlap self-check. */
let visible: Geo[] = [];
/** The visible boxes the row simulation moves: depth < STACK_FROM. Deeper boxes are placed by
 *  `placeStacks` relative to their head instead, so they are not simulated. */
let simNodes: Geo[] = [];
/** Visible boxes at depth STACK_FROM-1 that own a column block of indented lists. */
let colParents: Geo[] = [];
/** The simulated boxes grouped by depth — one entry per row, for the packing pass. */
let rows: Geo[][] = [];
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
    const lines = wrap(n.label, NODE_W - PAD_X * 2);
    const g: Geo = {
      node: n, x: 0, y: 0, vx: 0,
      w: NODE_W * s, h: (lines.length * LINE_H + PAD_Y * 2) * s, s, depth,
      pg: null, relX: 0, spread: 0, stackW: 0, stackH: 0, cols: [], effW: NODE_W * s,
      fg: null, bg: null, pinned: n === roots[0], vis: true, lines, cov, el: null,
    };
    geo.set(n, g);
    return g;
  }).sort((a, b) => a.depth - b.depth);
  for (const g of all) {
    g.pg = g.node.parent ? geo.get(byId.get(g.node.parent)!) ?? null : null;
    const fam = familyOf(g.node);
    g.fg = fam ? geo.get(fam) ?? null : null;
  }
  assignBranches();


  // row y: packed by the tallest box at each depth, plus ROW_GAP
  const rowH: number[] = [];
  for (const g of all) rowH[g.depth] = Math.max(rowH[g.depth] ?? 0, g.h);
  rowY = [0];
  for (let d = 1; d < rowH.length; d++) rowY[d] = rowY[d - 1]! + (rowH[d - 1] ?? 0) / 2 + ROW_GAP + (rowH[d] ?? 0) / 2;
  for (const g of all) g.y = rowY[g.depth]!;

  relPairs = RELATED.map((r) => [geo.get(byId.get(r.from)!), geo.get(byId.get(r.to)!)] as [Geo, Geo])
    .filter(([a, b]) => !!a && !!b);
}

/** Each box's depth STACK_FROM-1 branch ancestor; rerun when STACK_FROM changes. `all` is depth-ascending,
 *  so a deeper node's parent already has its own `bg` resolved by the time we get here. */
function assignBranches(): void {
  for (const g of all) g.bg = g.depth < STACK_FROM ? null : g.depth === STACK_FROM ? g.pg : (g.pg?.bg ?? null);
}

/** Bottom-up sizing of every visible box, recomputed whenever the level of detail changes (a hidden
 *  child reserves nothing, so a collapsed branch does not stretch the layout for boxes nobody sees).
 *
 *  Three regimes, by depth:
 *   - below STACK_FROM-1: a normal tidy-tree fan, children side by side.
 *   - at STACK_FROM-1: the parent of the lists. Its children's lists are packed into COLUMNS of at
 *     most COL_MAX_H, side by side, which is what keeps a leaf cluster together instead of smeared
 *     across one enormous row.
 *   - at or below STACK_FROM: part of an indented list; its footprint is the list's own size. */
function computeSpreads(): void {
  for (let i = all.length - 1; i >= 0; i--) {
    const g = all[i]!;
    g.cols = [];
    if (!g.vis) { g.spread = 0; g.stackW = 0; g.stackH = 0; g.effW = g.w; continue; }
    const kids = g.node.children.map((c) => G(c)).filter((cg) => cg.vis);
    // list size: children hang underneath, each indented one step
    g.stackW = g.w; g.stackH = g.h;
    for (const k of kids) {
      g.stackH += STACK_GAP + k.stackH;
      g.stackW = Math.max(g.stackW, STACK_INDENT + k.stackW);
    }
    if (g.depth >= STACK_FROM) {
      g.effW = g.stackW;
      g.spread = g.stackW;
    } else if (g.depth === STACK_FROM - 1) {
      // pack the children's lists into columns, greedily, keeping each column under COL_MAX_H
      let col: Col | null = null;
      for (const k of kids) {
        if (col && col.h + STACK_GAP + k.stackH <= COL_MAX_H) col.h += STACK_GAP + k.stackH;
        else g.cols.push(col = { items: [], h: k.stackH, w: 0, trunkX: 0 });
        col.items.push(k);
        col.w = Math.max(col.w, k.stackW);
      }
      const colsW = g.cols.reduce((s, c) => s + c.w, 0) + Math.max(0, g.cols.length - 1) * COL_GAP;
      g.effW = Math.max(g.w, colsW);
      g.spread = g.effW;
    } else {
      g.effW = g.w;
      g.spread = kids.length
        ? Math.max(g.w, kids.reduce((s, k) => s + k.spread, 0) + (kids.length - 1) * gapOf(g.depth + 1))
        : g.w;
    }
  }
}

/** Each visible child's target x offset from its parent, fanned out in sibling order and sized by
 *  `effW` — so a branch with a wide visible subtree pushes its siblings aside instead of overlapping
 *  them once its own children are revealed. */
function computeRelX(): void {
  for (const g of all) {
    if (!g.vis || g.depth >= STACK_FROM - 1) continue;   // deeper children are stacked, not fanned
    const kids = g.node.children.map((c) => G(c)).filter((cg) => cg.vis);
    if (!kids.length) continue;
    const gap = gapOf(g.depth + 1);
    // a column block is centred on its parent, so reserve each child's footprint around its centre
    const total = kids.reduce((s, k) => s + k.effW, 0) + (kids.length - 1) * gap;
    let cx = -total / 2;
    for (const cg of kids) { cg.relX = cx + cg.effW / 2; cx += cg.effW + gap; }
  }
}

/** Place one indented list: the head, then each visible descendant below the previous box and one
 *  STACK_INDENT further right. Returns the y the list ends at. */
function placeStack(g: Geo, left: number, top: number): number {
  g.x = left + g.w / 2; g.y = top + g.h / 2; g.vx = 0;
  let cy = top + g.h + STACK_GAP;
  for (const c of g.node.children) {
    const cg = G(c);
    if (!cg.vis) continue;
    cy = placeStack(cg, left + STACK_INDENT, cy) + STACK_GAP;
  }
  return cy - STACK_GAP;
}

/** Hang every column block under its parent: columns side by side, centred on the parent, each one a
 *  vertical run of indented lists. Runs after the row packing each tick, since a block's position is
 *  entirely determined by its parent's. */
function placeStacks(): void {
  for (const p of colParents) {
    const colsW = p.cols.reduce((s, c) => s + c.w, 0) + Math.max(0, p.cols.length - 1) * COL_GAP;
    let cx = p.x - colsW / 2;
    const top = p.y + p.h / 2 + ROW_GAP;
    for (const col of p.cols) {
      col.trunkX = cx - STACK_TRUNK;   // left of the items (not inside them), so the elbow into the
                                       // first item always bends forward instead of doubling back
      let cy = top;
      for (const item of col.items) cy = placeStack(item, cx, cy) + STACK_GAP;
      cx += col.w + COL_GAP;
    }
  }
}

/** Starting x positions: a left-to-right DFS; a leaf claims one slot, an internal node centres over its
 *  own children once they're placed (the classic simple tree layout — not leaf-weighted, so one giant
 *  child can't drag its parent far from the other). y is already fixed to its row by measureAll.
 *  Deterministic (no randomness), and close enough to a settled state that the sim converges fast. */
function seed(): void {
  const unit = NODE_W + GAP;
  const place = (g: Geo, x0: number): number => {
    g.vx = 0;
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

// y is not simulated at all: every box sits exactly on its depth's row (set once in measureAll), and
// all motion is horizontal within that row. Rows are spaced by ROW_GAP using each depth's *tallest*
// box, so boxes from different rows can never collide — which is what lets the whole vertical axis
// drop out of the simulation and keeps the rows perfectly crisp instead of staggering.
function tick(): void {
  const a = sim.alpha, vs = simNodes;
  // horizontal repulsion, only between boxes sharing a row (different rows cannot collide)
  for (let i = 0; i < vs.length; i++) {
    const g = vs[i]!;
    for (let j = i + 1; j < vs.length; j++) {
      const o = vs[j]!;
      if (g.depth !== o.depth) continue;
      let dx = o.x - g.x;
      if (Math.abs(dx) < 1) dx = (i + j) % 2 ? 1 : -1;   // coincident: nudge, no randomness
      const crossBranch = g.bg && o.bg && g.bg !== o.bg;
      const d2 = Math.max(dx * dx, REPEL_MIN_D2);        // floor, so a close pair can't blow up
      const f = REPEL * g.s * o.s * a / d2 * (crossBranch ? BRANCH_REPEL_MULT : 1);
      g.vx -= dx * f; o.vx += dx * f;
    }
  }
  for (const g of vs) {
    const pg = g.pg;
    if (pg?.vis) { // spring to the parent's x plus this child's tree-order offset, the heavier end moving less
      const dx = (g.x - pg.x) - g.relX, m = g.s + pg.s, f = dx * LINK_K * a;
      g.vx -= f * (pg.s / m); pg.vx += f * (g.s / m);
    }
    if (g.fg?.vis) g.vx -= (g.x - g.fg.x) * FAMILY_K * a; // long-range anchor to the family's column
    if (g.bg?.vis) g.vx -= (g.x - g.bg.x) * BRANCH_K * a; // tighter anchor to the branch's column
  }
  for (const [ga, gb] of relPairs) { // related topics drift horizontally toward each other
    if (!ga.vis || !gb.vis) continue;
    const dx = gb.x - ga.x, d = Math.abs(dx) || 1;
    if (d <= REL_REST) continue;
    const f = (d - REL_REST) / d * REL_K * a / 2;
    ga.vx += dx * f; gb.vx -= dx * f;
  }
  for (const g of vs) {
    if (g.pinned) { g.vx = 0; continue; }
    g.vx *= VD;
    if (Math.abs(g.vx) > V_MAX) g.vx = Math.sign(g.vx) * V_MAX;
    g.x += g.vx;
  }
  packRows();   // a hard constraint, not a force: boxes must not overlap even once cold
  placeStacks();
  measureBounds();
}

/** Resolve each row exactly: sort it by x, then sweep once left-to-right enforcing the minimum gap
 *  between neighbours. A sweep only ever pushes right, so the row is recentred afterwards on the
 *  centroid it had before — a constant shift, which cannot reintroduce an overlap.
 *
 *  This replaces a pairwise relaxation, which could not converge: the depth-4 row holds 38 boxes, and
 *  with y pinned they have no vertical escape, so a few relaxation passes always left some overlapping.
 *  One exact sweep is both cheaper and guaranteed. */
function packRows(): void {
  for (const row of rows) {
    if (row.length < 2) continue;
    row.sort((a, b) => a.x - b.x);
    let before = 0;
    for (const g of row) before += g.x;
    for (let i = 1; i < row.length; i++) {
      const p = row[i - 1]!, g = row[i]!;
      const extra = p.bg && g.bg && p.bg !== g.bg ? BRANCH_GAP : 0;
      // footprints are centred on the box (a column block is centred on its parent by placeStacks),
      // so neighbours must clear half of each
      const min = (p.effW + g.effW) / 2 + gapOf(g.depth) + extra;
      if (g.x - p.x < min) g.x = p.x + min;
    }
    let after = 0;
    for (const g of row) after += g.x;
    const shift = (before - after) / row.length;
    if (shift) for (const g of row) if (!g.pinned) g.x += shift;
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
  const saved = all.map((g) => [g.x, g.vx] as const);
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
  all.forEach((g, i) => { [g.x, g.vx] = saved[i]!; });
  bounds = boundsSave;
  sim.alpha = a0;
}

// ───────── rendering ─────────
let svg: SVGSVGElement;
let vp: SVGGElement;
let edgeLayer: SVGGElement, relLayer: SVGGElement, nodeLayer: SVGGElement, labelLayer: SVGGElement;
const nodeEls = new Map<string, SVGGElement>();
const tagbars = new Map<string, SVGGElement>();
/** Per node, the "+N children hidden at this zoom" badge. */
const moreEls = new Map<string, SVGGElement>();
const labelEls = new Map<string, SVGTextElement>();
let bounds = { x: 0, y: 0, w: 1, h: 1 };

type Anchor = { x: number; y: number; nx: number; ny: number };
/** Where the line towards `to` leaves `g`'s border, plus that border's outward normal. */
function anchor(g: Geo, to: { x: number; y: number }): Anchor {
  const dx = to.x - g.x, dy = to.y - g.y;
  return Math.abs(dx) * g.h > Math.abs(dy) * g.w
    ? { x: g.x + Math.sign(dx) * (g.w / 2 + 2), y: g.y, nx: Math.sign(dx), ny: 0 }
    : { x: g.x, y: g.y + Math.sign(dy) * (g.h / 2 + 2), nx: 0, ny: Math.sign(dy) };
}

/** Parent → child edges. Always bottom-centre of the parent to top-centre of the child, with purely
 *  vertical control points, so an edge leaves straight down and arrives straight up however far the
 *  child sits sideways — it bends across in the middle instead of exiting through a box's side.
 *  (Rows are spaced so the child's top is always below the parent's bottom, and a column block hangs below that.) */
function renderEdges(): void {
  const R = 6;   // corner radius of an elbow
  // down from the parent centre to a shared bus line, across to the column trunk tx, then down it
  const bus = (px: number, busY: number, tx: number): string => {
    const dir = Math.sign(tx - px);
    return dir === 0 ? `V${busY.toFixed(1)} `
      : `V${(busY - R).toFixed(1)} Q${px.toFixed(1)},${busY.toFixed(1)} ${(px + dir * R).toFixed(1)},${busY.toFixed(1)} ` +
        `H${(tx - dir * R).toFixed(1)} Q${tx.toFixed(1)},${busY.toFixed(1)} ${tx.toFixed(1)},${(busY + R).toFixed(1)} `;
  };
  // continue down the trunk at tx, then elbow right into the box's left edge at y2
  const elbow = (tx: number, x2: number, y2: number): string =>
    `V${(y2 - R).toFixed(1)} Q${tx.toFixed(1)},${y2.toFixed(1)} ${(tx + R).toFixed(1)},${y2.toFixed(1)} H${x2.toFixed(1)}`;
  const edge = (d: string): void => { svgEl("path", { d, class: "edge", "marker-end": "url(#arrow)" }, edgeLayer); };

  for (const g of all) {
    if (!g.vis) continue;

    if (g.cols.length) {   // parent of the column block: one bus per column, elbowing into each item
      const px = g.x, py = g.y + g.h / 2, busY = py + ROW_GAP / 2;
      for (const col of g.cols) {
        for (const item of col.items) {
          edge(`M${px.toFixed(1)},${py.toFixed(1)} ${bus(px, busY, col.trunkX)}${elbow(col.trunkX, item.x - item.w / 2 - 2, item.y)}`);
        }
      }
      continue;
    }

    if (g.depth >= STACK_FROM) {   // inside a list: straight down this box's own trunk into each child
      const tx = g.x - g.w / 2 + STACK_TRUNK, py = g.y + g.h / 2;
      for (const c of g.node.children) {
        const cg = G(c);
        if (!cg.vis) continue;
        edge(`M${tx.toFixed(1)},${py.toFixed(1)} ${elbow(tx, cg.x - cg.w / 2 - 2, cg.y)}`);
      }
      continue;
    }

    for (const c of g.node.children) {   // row to row: bottom centre to top centre, bending across
      const cg = G(c);
      if (!cg.vis) continue;
      const x1 = g.x, y1 = g.y + g.h / 2 + 2;
      const x2 = cg.x, y2b = cg.y - cg.h / 2 - 2;
      const STUB = 14;   // straight run right before the tip, so the arrowhead reads as perpendicular
      const y2 = y2b - STUB;
      const k = Math.max(18, (y2 - y1) * 0.5);
      edge(`M${x1.toFixed(1)},${y1.toFixed(1)} C${x1.toFixed(1)},${(y1 + k).toFixed(1)} ${x2.toFixed(1)},${(y2 - k).toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)} L${x2.toFixed(1)},${y2b.toFixed(1)}`);
    }
  }
}

/** Dotted "related" edges: box edge → box edge, bowed curve with an optional label. */
function renderRelated(): void {
  // a connection to a box the level of detail hides lands on its nearest visible ancestor instead
  const shown = (g: Geo | undefined): Geo | undefined => { while (g && !g.vis) g = g.pg ?? undefined; return g; };
  const drawn = new Set<string>();
  for (const r of RELATED) {
    const a = byId.get(r.from), b = byId.get(r.to);
    if (!a || !b) continue;
    let ga = geo.get(a), gb = geo.get(b);
    if (r.kind && r.kind !== "internal") {
      ga = shown(ga); gb = shown(gb);
      if (!ga || !gb || ga === gb) continue;
      const pair = `${ga.node.id}>${gb.node.id}`;
      if (drawn.has(pair)) continue;   // several hidden targets under one box: one line
      drawn.add(pair);
    }
    if (!ga?.vis || !gb?.vis) continue;
    // boxes almost on top of each other: route out to the right so curve and label don't cover them
    const sameColumn = Math.abs(ga.x - gb.x) < (ga.w + gb.w) / 2;
    // a connection between two boxes of one row: arc below the row instead of running through its boxes
    const sameRow = !!r.kind && !sameColumn && Math.abs(ga.y - gb.y) < (ga.h + gb.h) / 2;
    const below = (g: Geo): Anchor => ({ x: g.x, y: g.y + g.h / 2 + 2, nx: 0, ny: 1 });
    const p1: Anchor = sameColumn ? { x: ga.x + ga.w / 2 + 2, y: ga.y, nx: 1, ny: 0 } : sameRow ? below(ga) : anchor(ga, gb);
    const p2: Anchor = sameColumn ? { x: gb.x + gb.w / 2 + 2, y: gb.y, nx: 1, ny: 0 } : sameRow ? below(gb) : anchor(gb, ga);
    const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const k = sameColumn ? 24 + dist * 0.25 : sameRow ? Math.min(600, 40 + dist * 0.2) : Math.max(40, dist * 0.3);
    const c1 = { x: p1.x + p1.nx * k, y: p1.y + p1.ny * k }, c2 = { x: p2.x + p2.nx * k, y: p2.y + p2.ny * k };
    const ids = { "data-a": a.id, "data-b": b.id };
    const active = selectedNow === a.id || selectedNow === b.id;
    const cls = (base: string) => (active ? `${base} active` : base);
    const d = `M${p1.x.toFixed(1)},${p1.y.toFixed(1)} C${c1.x.toFixed(1)},${c1.y.toFixed(1)} ${c2.x.toFixed(1)},${c2.y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
    if (!r.kind) {
      svgEl("path", { d, class: cls("edge-related"), "marker-end": "url(#arrow-dotted)", ...ids }, relLayer);
      continue;
    }
    // a connection (solid / suggested / internal), in the colour of the box it starts from
    svgEl("path", {
      d, class: cls(`edge-related edge-link ${r.kind}`), "marker-end": "url(#arrow-link)",
      style: `--g:${familyColor(a)}`, ...ids,
    }, relLayer);
    // the label sits at the curve's midpoint (cubic Bézier at t = ½) and shows while one of its ends is
    // selected; a line rerouted to an ancestor has none, since several of those share one arc
    if (r.label && ga.node === a && gb.node === b) {
      const mx = (p1.x + 3 * c1.x + 3 * c2.x + p2.x) / 8, my = (p1.y + 3 * c1.y + 3 * c2.y + p2.y) / 8;
      svgEl("text", { x: mx, y: my, "text-anchor": "middle", class: cls("edge-label"), ...ids }, labelLayer)
        .textContent = (r.kind === "suggested" ? "suggested: " : "") + r.label;
    }
  }
}

/** The "+N" badge on a box whose children the current level of detail hides: N is how many boxes
 *  pop out of it at the next zoom step. Redrawn on every level change, since N depends on the level. */
function paintMore(): void {
  for (const g of all) {
    const bar = moreEls.get(g.node.id);
    if (!bar) continue;
    bar.textContent = "";
    if (!g.vis) continue;
    const n = g.node.children.filter((c) => !G(c).vis).length;
    if (!n) continue;
    const s = g.s, h = 21 * s, w = (n > 9 ? 35 : 28) * s;
    const cx = g.w - w / 2 - 6 * s, cy = g.h;
    svgEl("rect", { class: "more-pill", x: cx - w / 2, y: cy - h / 2, width: w, height: h, rx: h / 2, ry: h / 2 }, bar);
    svgEl("text", { class: "more-text", x: cx, y: cy, "text-anchor": "middle", "dominant-baseline": "central" }, bar)
      .textContent = `+${n}`;
  }
}

/** Centre a box's label unless it is a leaf at this zoom level: a box with no currently-visible
 *  child reads like a list item and stays left-aligned, while anything with a visible child (down
 *  to the box that owns the deepest visible row) reads like a heading and centres. Recomputed on
 *  every level change, since "no visible child" depends on the level, not just on the data: a box
 *  that looks like a leaf because its children are hidden switches to centred the moment zooming
 *  in reveals them, and back when it collapses again. */
function paintLabelAlign(): void {
  for (const g of all) {
    const text = labelEls.get(g.node.id);
    if (!text || !g.vis) continue;
    const centered = g.node.children.some((c) => G(c).vis);
    const x = centered ? g.w / 2 : PAD_X * g.s;
    if (centered) text.setAttribute("text-anchor", "middle"); else text.removeAttribute("text-anchor");
    text.setAttribute("x", `${x}`);
    for (const t of text.querySelectorAll("tspan")) t.setAttribute("x", `${x}`);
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
    moreEls.set(n.id, svgEl("g", { class: "more" }, el));
    // x is a placeholder: paintLabelAlign sets the real x/text-anchor once vis is known for this
    // level (renderNodes runs before the first setLevel, with every node provisionally vis=true).
    const text = svgEl("text", { class: "label", x: PAD_X * s, y: (PAD_Y + LINE_H - 4) * s }, el);
    g.lines.forEach((line, i) => { svgEl("tspan", { x: PAD_X * s, dy: i ? LINE_H * s : 0 }, text).textContent = line; });
    labelEls.set(n.id, text);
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
  nodeEls.clear(); tagbars.clear(); moreEls.clear(); labelEls.clear();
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
// k at which depth 3, 4, 5, 6 join the layout; depth 0-ALWAYS always show,
// deep zoom shows all. Hidden boxes take part in no force, so a level collapses the cloud instead
// of leaving a hole where its boxes used to sit.
const LOD_THRESHOLDS = [0.4, 0.65, 1.0, 1.4];
const ALWAYS = 2;            // depths 0..ALWAYS (STEM, the fields, their top-level topics) always show
const HYST = 0.92;           // a level is kept until k drops this far below the threshold that opened it
let level = ALWAYS;

function levelFor(k: number, cur: number): number {
  let d = ALWAYS;
  for (const t of LOD_THRESHOLDS) { if (k >= (d < cur ? t * HYST : t)) d++; else break; }
  return d >= ALWAYS + LOD_THRESHOLDS.length ? Infinity : d;
}
/** Same ladder, no hysteresis: a pure function of k, used to converge `fit()` without the memory
 *  that makes interactive zoom sticky (which would otherwise make a cold fit() land anywhere). */
function plainLevelFor(k: number): number {
  let d = ALWAYS;
  for (const t of LOD_THRESHOLDS) { if (k >= t) d++; else break; }
  return d >= ALWAYS + LOD_THRESHOLDS.length ? Infinity : d;
}
/** The discrete levels `fit()` can land on, in order — lets it step one at a time instead of
 *  jumping straight to whatever a first, possibly wild, k implies and overshooting past the level
 *  whose bounds that k is actually consistent with. */
const LEVELS = [...LOD_THRESHOLDS.map((_, i) => ALWAYS + i), Infinity];
/** k at which a box of this depth is part of the layout. */
const kForDepth = (depth: number): number => (depth <= ALWAYS ? 0 : LOD_THRESHOLDS[depth - ALWAYS - 1] ?? LOD_THRESHOLDS.at(-1)!);

function setLevel(max: number, force = false): void {
  if (max === level && !force) return;
  const grew = max === Infinity || max > level;
  level = max;
  const stackFrom = max >= SPLIT_LEVEL ? STACK_SPLIT : STACK_COMPACT;
  if (stackFrom !== STACK_FROM) {
    STACK_FROM = stackFrom;
    assignBranches();
    for (const g of all) if (g.depth < STACK_FROM) g.y = rowY[g.depth]!; // back onto its row
  }
  visible = [];
  simNodes = [];
  rows = [];
  for (const g of all) {
    g.vis = g.depth <= max;
    if (g.vis) {
      visible.push(g);
      if (g.depth < STACK_FROM) { simNodes.push(g); (rows[g.depth] ??= []).push(g); }
    }
    g.el?.classList.toggle("lod-hidden", !g.vis);
  }
  rows = rows.filter(Boolean);
  computeSpreads();
  computeRelX();
  colParents = all.filter((g) => g.vis && g.depth === STACK_FROM - 1 && g.cols.length);
  paintMore();
  paintLabelAlign();
  placeStacks();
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
  const place = (maxK: number): void => {
    view.k = Math.max(K_MIN, Math.min(w / bounds.w, h / bounds.h, 1.1, maxK));
    view.x = (w - bounds.w * view.k) / 2 - bounds.x * view.k;
    view.y = (h - bounds.h * view.k) / 2 - bounds.y * view.k;
    renderView();
  };
  const tried = new Set<number>();
  for (let pass = 0; pass <= LEVELS.length; pass++) {
    place(Infinity);
    const want = plainLevelFor(view.k);
    if (want === level) break;
    // A level can be too wide for its own k while the one below fits with room for the next (the
    // split at SPLIT_LEVEL does this): settle on the lower one, just below the zoom that would open more.
    if (want < level && tried.has(want)) {
      setLevel(want);
      place(LOD_THRESHOLDS[want - ALWAYS]! * 0.98);
      break;
    }
    tried.add(level);
    const i = LEVELS.indexOf(level), wi = LEVELS.indexOf(want);
    setLevel(LEVELS[i + Math.sign(wi - i)]!);
  }
  updateLOD(); // reconcile the live (hysteretic) LOD state with wherever this settled
}

/** Centre the visible boxes on screen at the current zoom, without changing k (so the level stays put). */
export function centerView(): void {
  if (!vp) return;
  const { w, h } = svgSize();
  if (!w || !h) return;
  view.x = w / 2 - (bounds.x + bounds.w / 2) * view.k;
  view.y = h / 2 - (bounds.y + bounds.h / 2) * view.k;
  renderView();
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
