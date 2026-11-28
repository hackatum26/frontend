// The top bar (views, search, filter toggle, colour, zoom, settings), the filter bar and the map legend.
import type { CSSProperties, RefObject } from "react";
import { useLocation, useNavigate } from "react-router";
import { useTheme } from "@/theme";
import { QUIZ_PATH, isQuizPath, mapUrl, rememberMapHash } from "@/game/quizRoute";
import { COURSES, FACETS, FAMILIES, STAR_LEGEND, courseColor, courseShort, facetValue, familyColor, root, tagCount, treeNodes } from "../data";
import { filterResult } from "../filters";
import { fit, zoomBy } from "../map";
import { searchResult } from "../search";
import { VIEWS, type View } from "../settings";
import { clearFilters, select, setFilter, setState, setView, useStore } from "../store";

const VIEW_LABELS: Record<View, [string, string]> = {
  map: ["Map", "Lineage map (V)"],
  lectures: ["Lectures", "The courses lecture by lecture (V)"],
  upload: ["Upload", "Add a lecture's sources (V)"],
};

const Dot = ({ facet, value }: { facet: string; value: string }) =>
  <i className="dot" style={{ background: facetValue.get(`${facet}:${value}`)?.color }} />;

export function Topbar({ onSettings, searchRef }: { onSettings: () => void; searchRef: RefObject<HTMLInputElement | null> }) {
  const view = useStore((s) => s.view);
  const query = useStore((s) => s.query);
  const colorBy = useStore((s) => s.colorBy);
  const filtersOpen = useStore((s) => s.filtersOpen);
  const filters = useStore((s) => s.filters);
  const { active, count } = filterResult(filters);
  // The Quiz tab (src/game) is a route of its own, shown on top of the map.
  const navigate = useNavigate();
  const onQuiz = isQuizPath(useLocation().pathname);
  const onMap = view === "map" && !onQuiz;

  return (
    <header className="topbar">
      <h1 className="title">{root.label}</h1>
      <div className="seg" role="group" aria-label="View">
        {VIEWS.map((v) => (
          <button key={v} aria-pressed={!onQuiz && view === v} title={VIEW_LABELS[v][1]}
            onClick={() => {
              if (onQuiz) navigate(mapUrl());
              setView(v);
            }}>{VIEW_LABELS[v][0]}</button>
        ))}
        <button aria-pressed={onQuiz} title="Quiz, cards, market and mascots"
          onClick={() => {
            if (onQuiz) return;
            rememberMapHash();
            navigate(QUIZ_PATH);
          }}>Quiz</button>
      </div>
      {/* Search, filter and colouring belong to the map; the Quiz tab doesn't use them. */}
      {!onQuiz && <div className="search">
        <input id="search" ref={searchRef} type="search" placeholder="Search… (/)" autoComplete="off" aria-label="Search methods"
          value={query}
          onChange={(e) => setState({ query: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              const [first] = searchResult(query).ranked;
              if (first) select(first.id, { center: true });
            } else if (e.key === "Escape") {
              setState({ query: "" });
              e.currentTarget.blur();
            }
          }} />
      </div>}
      {!onQuiz && (
        <button className="btn btn-filter" aria-expanded={filtersOpen} aria-controls="filterbar" data-count={active ? String(count) : ""}
          onClick={() => setState({ filtersOpen: !filtersOpen })}>Filter</button>
      )}
      {!onQuiz && (
        <label className="colorby">Colour by{" "}
          <select id="color-by" value={colorBy} onChange={(e) => setState({ colorBy: e.target.value })}>
            <option value="family">Family</option>
            {FACETS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
          </select>
        </label>
      )}
      <div className="actions">
        {!onQuiz && (
          <>
            <button className="icon-btn" title="Fit to screen (F)" aria-label="Fit to screen" disabled={!onMap} onClick={fit}>⤢</button>
            <button className="icon-btn" title="Zoom out (−)" aria-label="Zoom out" disabled={!onMap} onClick={() => zoomBy(0.8)}>−</button>
            <button className="icon-btn" title="Zoom in (+)" aria-label="Zoom in" disabled={!onMap} onClick={() => zoomBy(1.25)}>+</button>
          </>
        )}
        <ThemeButton />
        <button className="icon-btn" title="Settings" aria-label="Settings" onClick={onSettings}>⚙</button>
      </div>
    </header>
  );
}

function ThemeButton() {
  const { theme, toggle } = useTheme();
  return (
    <button className="icon-btn" title="Light / dark theme" aria-label="Light / dark theme" onClick={toggle}>
      {theme === "dark" ? "☀" : "☾"}
    </button>
  );
}

export function Filterbar() {
  const open = useStore((s) => s.filtersOpen);
  const filters = useStore((s) => s.filters);
  const { active } = filterResult(filters);
  return (
    <div className="filterbar" id="filterbar" hidden={!open}>
      {FACETS.map((f) => (
        <div className="fb-row" key={f.id}>
          <span className="fb-label">{f.label}</span>
          <div className="fb-chips">
            {f.values.map((v) => (
              <button key={v.id} className="fchip" aria-pressed={!!filters[f.id]?.includes(v.id)} onClick={() => setFilter(f.id, v.id)}>
                <Dot facet={f.id} value={v.id} />{v.label} <small>{tagCount.get(`${f.id}:${v.id}`)}</small>
              </button>
            ))}
          </div>
        </div>
      ))}
      <button className="btn btn-small" id="fb-clear" hidden={!active} onClick={clearFilters}>Clear filters</button>
    </div>
  );
}

export function MatchCount() {
  const filters = useStore((s) => s.filters);
  const { active, hit } = filterResult(filters);
  return <div className="match-count" id="match-count" hidden={!active}>{active && `${hit.size} of ${treeNodes.length} boxes match`}</div>;
}

export function Legend() {
  const view = useStore((s) => s.view);
  const colorBy = useStore((s) => s.colorBy);
  if (view !== "map") return null;
  const facet = FACETS.find((f) => f.id === colorBy);
  return (
    <div className="legend" id="legend">
      {facet
        ? facet.values.map((x) => (
          <button key={x.id} className="lg-btn" onClick={() => setFilter(facet.id, x.id)}><Dot facet={facet.id} value={x.id} />{x.label}</button>
        ))
        : FAMILIES.map((f) => <span key={f.id}><i className="sw" style={{ "--g": familyColor(f) } as CSSProperties} />{f.label}</span>)}
      <span><i className="ln" />is a kind of</span><span><i className="ln ln-dot" />related</span>
      {COURSES.map((c) => <span key={c.id}><i className="cov" style={{ background: courseColor(c.id) }} />{courseShort(c.id)}</span>)}
      <span>{STAR_LEGEND}</span>
    </div>
  );
}
