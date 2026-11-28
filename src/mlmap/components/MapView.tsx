// The lineage map. Layout, drawing, pan and zoom stay imperative in map.ts (fast, and React would not
// simplify them); this component mounts the SVG and pushes the store's state into it.
import { useEffect, useLayoutEffect, useRef } from "react";
import { RELATED, usedBy, usedViaFamily } from "../data";
import { filterResult } from "../filters";
import { buildMap, centerView, fit, initMap, markFilter, markSearch, markSelection, pauseMap, zoomBy } from "../map";
import { searchResult } from "../search";
import { useStore } from "../store";

export function MapView() {
  const svgRef = useRef<SVGSVGElement>(null);
  const vpRef = useRef<SVGGElement>(null);
  const view = useStore((s) => s.view);
  const selectedId = useStore((s) => s.selectedId);
  const query = useStore((s) => s.query);
  const filters = useStore((s) => s.filters);
  const filtersOpen = useStore((s) => s.filtersOpen);
  const visible = view === "map";

  // build once; layout effects run in order, so the map exists before the effects below
  useLayoutEffect(() => {
    buildMap(svgRef.current!, vpRef.current!);
    return initMap();
  }, []);
  useLayoutEffect(() => {
    // boxes that use this concept, directly or via their family
    const linked = new Set([...(usedBy.get(selectedId) ?? []), ...(usedViaFamily.get(selectedId) ?? [])].map((b) => b.id));
    // … and the other end of every connection (solid / suggested) from or to it
    for (const r of RELATED) {
      if (!r.kind || r.kind === "internal") continue;
      if (r.from === selectedId) linked.add(r.to); else if (r.to === selectedId) linked.add(r.from);
    }
    markSelection(selectedId, linked);
  }, [selectedId]);
  useLayoutEffect(() => { markSearch(searchResult(query).boxes); }, [query]);
  useLayoutEffect(() => { const r = filterResult(filters); markFilter(r.states, r.active); }, [filters]);
  // the explorer changes the map's width; the sim burns no frames while another view covers it
  const zoomedIn = useRef(false);
  useLayoutEffect(() => {
    pauseMap(!visible);
    if (!visible) return;
    fit();
    // start zoomed in, as if "+" were pressed twice after the first fit, then re-centre on the
    // layout that zoom opened up (more levels show, so the content is no longer centred)
    if (!zoomedIn.current) { zoomedIn.current = true; zoomBy(1.25); zoomBy(1.25); centerView(); }
  }, [visible, filtersOpen]);

  useEffect(() => {
    let timer: number | undefined;
    const onResize = () => { clearTimeout(timer); timer = window.setTimeout(() => { if (svgRef.current?.style.display !== "none") fit(); }, 120); };
    window.addEventListener("resize", onResize);
    return () => { window.removeEventListener("resize", onResize); clearTimeout(timer); };
  }, []);

  return (
    <svg id="map" role="img" aria-label="Lineage of machine learning models" ref={svgRef} style={visible ? undefined : { display: "none" }}>
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" className="arrow-head" />
        </marker>
        <marker id="arrow-dotted" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" className="arrow-head-dotted" />
        </marker>
        <marker id="arrow-link" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="context-stroke" />
        </marker>
      </defs>
      <g id="viewport" ref={vpRef} />
    </svg>
  );
}
