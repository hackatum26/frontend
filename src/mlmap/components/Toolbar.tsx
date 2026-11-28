// The top bar (views, search, zoom, settings) and the map legend.
import type { RefObject } from "react";
import { Upload as UploadIcon } from "lucide-react";
import { useLocation, useNavigate } from "react-router";
import { useTheme } from "@/theme";
import { QUIZ_PATH, isQuizPath, mapUrl, rememberMapHash } from "@/game/quizRoute";
import logo from "@/assets/logo.png";
import { root } from "../data";
import { fit, zoomBy } from "../map";
import { searchResult } from "../search";
import { VIEWS, type View } from "../settings";
import { select, setState, setView, useStore } from "../store";

const VIEW_LABELS: Record<View, [string, string]> = {
  map: ["Map", "Lineage map (V)"],
  lectures: ["Lectures", "The courses lecture by lecture (V)"],
  upload: ["Upload", "Add a lecture's sources (V)"],
};

export function Topbar({ onSettings, searchRef }: { onSettings: () => void; searchRef: RefObject<HTMLInputElement | null> }) {
  const view = useStore((s) => s.view);
  const query = useStore((s) => s.query);
  // The Quiz tab (src/game) is a route of its own, shown on top of the map.
  const navigate = useNavigate();
  const onQuiz = isQuizPath(useLocation().pathname);
  const onMap = view === "map" && !onQuiz;

  return (
    <header className="topbar">
      <h1 className="title"><img src={logo} alt={root.label} /></h1>
      <div className="seg" role="group" aria-label="View">
        {VIEWS.filter((v) => v !== "upload").map((v) => (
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
        <button className="seg-upload" aria-pressed={!onQuiz && view === "upload"} title={VIEW_LABELS.upload[1]}
          onClick={() => {
            if (onQuiz) navigate(mapUrl());
            setView("upload");
          }}><UploadIcon size={14} />{VIEW_LABELS.upload[0]}</button>
      </div>
      {/* Search belongs to the map; the Quiz tab doesn't use it. */}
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

export function Legend() {
  const view = useStore((s) => s.view);
  if (view !== "map") return null;
  return (
    <div className="legend" id="legend">
      <span><i className="ln" />is a kind of</span><span><i className="ln ln-dot" />related</span>
      <span><i className="ln ln-link" />connection</span><span><i className="ln ln-link ln-dot" />suggested connection</span>
    </div>
  );
}
