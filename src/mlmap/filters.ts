// Tag filters: which boxes match the selected facet values. Within a facet the selected values are OR-ed, across facets AND-ed.
import { ancestors, box, treeNodes } from "./data";
import type { Box, FilterState } from "@/api/types";

export interface FilterResult {
  active: boolean;
  count: number;                       // selected tags
  hit: Set<string>;                    // matching tree boxes
  states: Map<string, FilterState>;    // how each tree box looks
}

let last: { filters: Record<string, string[]>; result: FilterResult } | null = null;

/** Computed once per filter state (the store replaces `filters` on every change). */
export function filterResult(filters: Record<string, string[]>): FilterResult {
  if (last?.filters === filters) return last.result;
  const count = Object.values(filters).reduce((s, v) => s + v.length, 0);
  const active = count > 0;
  const matches = (n: Box) => Object.entries(filters).every(([f, vals]) => !vals.length || (n.tags[f] ?? []).some((v) => vals.includes(v)));
  const hit = new Set(treeNodes.filter(matches).map((n) => n.id));
  const ghost = new Set<string>(); // ancestors of matches stay readable
  for (const id of hit) for (const a of ancestors(box(id))) ghost.add(a.id);
  const states = new Map<string, FilterState>(treeNodes.map((n) =>
    [n.id, !active || hit.has(n.id) ? "" : ghost.has(n.id) ? "ghost" : "dim"]));
  const result = { active, count, hit, states };
  last = { filters, result };
  return result;
}
