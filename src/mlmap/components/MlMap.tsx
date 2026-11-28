// The feature root: top bar, lecture explorer, the views, the box page and the settings dialog.
import { useEffect, useRef, type RefObject } from "react";
import { useLocation } from "react-router";
import QuizApp from "@/game/QuizApp";
import { isQuizPath } from "@/game/quizRoute";
import { root } from "../data";
import { fit, zoomBy } from "../map";
import { DEFAULTS } from "../settings";
import { closeChat, closeQuestion, getState, goBack, nextView, setState, setView, stepQuestion, toggleAnswer, useStore } from "../store";
import { AskAgent } from "./AskAgent";
import { BoxPage } from "./BoxPage";
import { Explorer, ExplorerToggle } from "./Explorer";
import { Lectures } from "./Lectures";
import { Upload } from "./Upload";
import { MapView } from "./MapView";
import { Legend, Topbar } from "./Toolbar";
import { isHiddenCourseUnlocked, HIDDEN_ROOT } from "@/api/mock";
import { invalidateMapData } from "@/api/client";

export function MlMap() {
  const searchRef = useRef<HTMLInputElement>(null);
  const settingsRef = useRef<HTMLDialogElement>(null);
  const view = useStore((s) => s.view);
  // The Quiz tab lies over the map; the map stays mounted (map.ts must not mount twice).
  const onQuiz = isQuizPath(useLocation().pathname);

  useEffect(() => { document.title = root.label; }, []);

  useEffect(() => {
    if (view === "upload" || !isHiddenCourseUnlocked()) return;
    const hasHiddenCourse = window.MAP_DATA.nodes.some((n) => n.id === HIDDEN_ROOT);
    if (!hasHiddenCourse) {
      invalidateMapData();
      window.location.reload();
    }
  }, [view]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Quiz has its own keyboard shortcuts (1–4, Space, Enter, Esc).
      if (isQuizPath(window.location.pathname)) return;
      if ((e.target instanceof Element && e.target.matches("input, textarea, select")) || document.querySelector("dialog[open]")) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const { question, page, chatOpen } = getState();
      // the question on screen: a lecture's question stays open underneath a box page
      const q = page && question?.lecKey ? null : question;
      switch (e.key) {
        case "/": e.preventDefault(); searchRef.current?.focus(); searchRef.current?.select(); break;
        case "f": case "F": fit(); break;
        case "v": case "V": setView(nextView()); break;
        case "+": case "=": zoomBy(1.25); break;
        case "-": zoomBy(0.8); break;
        case "ArrowLeft": if (q) stepQuestion(-1); break;
        case "ArrowRight": if (q) stepQuestion(1); break;
        case "a": case "A": if (q) toggleAnswer(); break;
        case "Escape":
          // the chat floats over the box page, so it closes first rather than fighting goBack()
          if (chatOpen) closeChat();
          else if (page) goBack();
          else if (q) closeQuestion();
          break;
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <Topbar searchRef={searchRef} onSettings={() => settingsRef.current?.showModal()} />
      <main className="layout">
        {/* The map's filters only apply to the map, not Quiz or the other tabs. */}
        {view === "map" && !onQuiz && <Explorer />}
        <section className="canvas-wrap" id="canvas-wrap">
          <Lectures />
          <Upload />
          <MapView />
          <Legend />
          {view === "map" && !onQuiz && <ExplorerToggle />}
          <BoxPage />
          <AskAgent />
          {onQuiz && <QuizApp />}
        </section>
      </main>
      <SettingsDialog ref={settingsRef} />
    </>
  );
}

function SettingsDialog({ ref }: { ref: RefObject<HTMLDialogElement | null> }) {
  const rootDir = useStore((s) => s.root);
  const vault = useStore((s) => s.vault);
  const rootIn = useRef<HTMLInputElement>(null);
  const vaultIn = useRef<HTMLInputElement>(null);

  return (
    <dialog id="settings" ref={ref}
      onClose={(e) => {
        const dlg = e.currentTarget;
        if (dlg.returnValue === "save") {
          let r = rootIn.current?.value.trim() || DEFAULTS.root;
          if (r && !r.endsWith("/")) r += "/";
          setState({ root: r, vault: vaultIn.current?.value.trim() || DEFAULTS.vault }); // file links depend on these
        } else if (rootIn.current && vaultIn.current) {
          rootIn.current.value = rootDir; vaultIn.current.value = vault;
        }
        dlg.returnValue = "";
      }}>
      <form method="dialog" className="settings-form">
        <h2>Settings</h2>
        <label>
          Data folder (where the course folders live)
          <input ref={rootIn} key={`r-${rootDir}`} type="text" placeholder="data/" defaultValue={rootDir} />
          <small>Relative to this page, or an absolute <code>file:///…/</code> URL. Must end with <code>/</code>. Empty: no file links.</small>
        </label>
        <label>
          Obsidian vault name (for topic-mapping links)
          <input ref={vaultIn} key={`v-${vault}`} type="text" placeholder="WS26:27" defaultValue={vault} />
        </label>
        <div className="settings-actions">
          <button value="cancel" className="btn">Cancel</button>
          <button value="save" className="btn btn-primary">Save</button>
        </div>
      </form>
    </dialog>
  );
}
