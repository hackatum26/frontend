// The concepts view: models (rows) × concepts (columns); ● = uses, ○ = inherited from its family.
import { memo, useLayoutEffect, useMemo, useRef, type MouseEvent } from "react";
import { conceptGroups, inheritedUses, isConcept, root, setupIds, treeNodes, box } from "../data";
import { filterResult } from "../filters";
import { searchResult } from "../search";
import { select, useStore } from "../store";
import type { Box, FilterState } from "@/api/types";

// concepts nobody uses get no column; learning paradigms are tags, not "uses"
const usedSomewhere = new Set(treeNodes.flatMap((n) => n.uses));
const groups = conceptGroups
  .map((g) => ({ g, cols: (g.children.length ? g.children : [g]).filter((c) => usedSomewhere.has(c.id) && !setupIds.has(c.id)) }))
  .filter((x) => x.cols.length);
const columns = groups.flatMap((x) => x.cols);
const firstInGroup = new Set(groups.map((x) => x.cols[0]));

/** Rows in tree order, with their depth. */
const ROWS: { n: Box; depth: number }[] = [];
(function walk(n: Box, depth: number) {
  if (n !== root) ROWS.push({ n, depth });
  n.children.forEach((c) => walk(c, depth + 1));
})(root, 0);

const cx = (...c: (string | false | null | undefined)[]): string => c.filter(Boolean).join(" ");
const open = (id: string) => () => select(id, { center: false });

const Row = memo(function Row({ n, depth, sel, selCols, match, fs }: {
  n: Box; depth: number; sel: boolean; selCols: Set<number> | null; match: boolean; fs: FilterState;
}) {
  const inh = inheritedUses(n);
  return (
    <tr className={cx(n.kind === "category" && "fam", `g-${n.group}`, sel && "sel", match && "match", fs === "ghost" && "ghost")} hidden={fs === "dim"}>
      <th className="mx-row" style={{ paddingLeft: 8 + (depth - 1) * 14 }} onClick={open(n.id)}><span>{n.label}</span></th>
      {columns.map((c, i) => {
        const cls = cx("mx-cell", firstInGroup.has(c) && "first", selCols?.has(i) && "sel");
        const via = inh.get(c.id);
        if (n.uses.includes(c.id)) return <td key={i} className={`${cls} on`} data-col={i} title={`${n.label} uses ${c.label}`} onClick={open(c.id)}>●</td>;
        if (via) return <td key={i} className={`${cls} inh`} data-col={i} title={`${n.label} uses ${c.label} (via ${via.label})`} onClick={open(c.id)}>○</td>;
        return <td key={i} className={cls} data-col={i} />;
      })}
    </tr>
  );
});

export function Matrix() {
  const view = useStore((s) => s.view);
  const selectedId = useStore((s) => s.selectedId);
  const query = useStore((s) => s.query);
  const filters = useStore((s) => s.filters);
  const ref = useRef<HTMLDivElement>(null);
  const hits = searchResult(query).boxes;
  const { states } = filterResult(filters);
  const n = box(selectedId);
  const concept = isConcept(n);
  const selCols = useMemo(() => (concept
    ? new Set((n.children.length ? n.children : [n]).map((c) => columns.indexOf(c)).filter((i) => i >= 0))
    : null), [n, concept]);

  useLayoutEffect(() => {
    if (view !== "matrix" || !ref.current) return;
    ref.current.querySelector(concept ? "th.mx-col.sel, th.mx-group.sel" : "tr.sel")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [selectedId, view]);

  // column hover: highlight the whole column (plain DOM, so hovering does not re-render the table)
  const hovered = useRef<Element[]>([]);
  const clearHover = () => { hovered.current.forEach((x) => x.classList.remove("col-hover")); hovered.current = []; };
  const onOver = (e: MouseEvent) => {
    const c = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-col]") : null;
    clearHover();
    if (c && ref.current) {
      hovered.current = [...ref.current.querySelectorAll(`[data-col="${c.dataset.col}"]`)];
      hovered.current.forEach((x) => x.classList.add("col-hover"));
    }
  };

  return (
    <div className={cx("matrix", hits && "searching")} id="matrix" hidden={view !== "matrix"} ref={ref} onMouseOver={onOver} onMouseLeave={clearHover}>
      <table className="mx">
        <thead>
          <tr>
            <th className="mx-corner" rowSpan={2}><span>Model ↓ · Concept →</span></th>
            {groups.map(({ g, cols }) => (
              <th key={g.id} className={cx("mx-group", g.id === selectedId && "sel", hits?.has(g.id) && "match")} colSpan={cols.length} title={g.label} onClick={open(g.id)}>
                <span>{g.label}</span>
              </th>
            ))}
          </tr>
          <tr>
            {columns.map((c, i) => (
              <th key={c.id} className={cx("mx-col", firstInGroup.has(c) && "first", (c.id === selectedId || selCols?.has(i)) && "sel", hits?.has(c.id) && "match")}
                data-col={i} title={c.label} onClick={open(c.id)}>
                <span>{c.label}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map(({ n: r, depth }) => (
            <Row key={r.id} n={r} depth={depth} sel={!concept && r.id === selectedId} selCols={selCols}
              match={!!hits?.has(r.id)} fs={states.get(r.id) ?? ""} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
