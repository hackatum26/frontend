// Lecture filter: which boxes belong to the lectures picked in the Explorer (OR-ed).
import { ancestors, box, boxLecKeys, treeNodes } from "./data";
import type { FilterState } from "@/api/types";

/** Reserved filter key: lecture keys picked in the Explorer. */
export const LEC = "@lec";

export interface FilterResult {
  active: boolean;
  count: number;                       // selected lectures
  hit: Set<string>;                    // matching tree boxes
  states: Map<string, FilterState>;    // how each tree box looks
}

let last: { filters: Record<string, string[]>; result: FilterResult } | null = null;

/** Computed once per filter state (the store replaces `filters` on every change). */
export function filterResult(filters: Record<string, string[]>): FilterResult {
  if (last?.filters === filters) return last.result;
  const picks = filters[LEC] ?? [];
  const count = picks.length;
  const active = count > 0;
  const hit = new Set(active ? treeNodes.filter((n) => (boxLecKeys.get(n.id) ?? []).some((k) => picks.includes(k))).map((n) => n.id) : []);
  const ghost = new Set<string>(); // ancestors of matches stay readable
  for (const id of hit) for (const a of ancestors(box(id))) ghost.add(a.id);
  const states = new Map<string, FilterState>(treeNodes.map((n) =>
    [n.id, !active || hit.has(n.id) ? "" : ghost.has(n.id) ? "ghost" : "dim"]));
  const result = { active, count, hit, states };
  last = { filters, result };
  return result;
}
