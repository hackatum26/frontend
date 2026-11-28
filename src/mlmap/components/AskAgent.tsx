// Floating "ask the mascot" chat. Purely mocked — no backend call, see `reply()` below for the one
// spot a real endpoint would plug in. The avatar wears whichever pack the user equipped in the Quiz
// (src/game/rewards.ts), via the live `useRewards()` hook, so it switches the moment they change it
// in the Mascots shop. Stays mounted (hidden via the `hidden` attribute, not unmounted) so the
// conversation survives switching tabs, the way Upload.tsx and Lectures.tsx already hide themselves.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLocation } from "react-router";
import Mascot from "@/game/Mascot";
import { packsById } from "@/game/mascotPacks";
import { useRewards } from "@/game/rewards";
import { isQuizPath } from "@/game/quizRoute";
import { closeChat, pushChat, toggleChat, useStore } from "../store";
import "./AskAgent.css";

const GREETING = "Ask me anything!";

/** Stand-in for a real backend call. Swap this out for a `fetch` once one exists. */
function reply(): string {
  return "I'm just a mock for now — no model is wired up yet, but ask away!";
}

export function AskAgent() {
  const view = useStore((s) => s.view);
  const onQuiz = isQuizPath(useLocation().pathname);
  const open = useStore((s) => s.chatOpen);
  const log = useStore((s) => s.chatLog);
  const rewards = useRewards();
  const [bubbleVisible, setBubbleVisible] = useState(true);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const openedBefore = useRef(false); // guards the focus-return effect below from firing on first mount

  // the invite bubble shows on load, then gets out of the way until hovered/focused
  useEffect(() => {
    const t = setTimeout(() => setBubbleVisible(false), 6000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (open) { inputRef.current?.focus(); openedBefore.current = true; }
    else if (openedBefore.current) fabRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [log, open]);

  const name = packsById.get(rewards.active)?.name ?? "Mascot";

  const send = (e: FormEvent): void => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    pushChat({ from: "user", text });
    setDraft("");
    setTimeout(() => pushChat({ from: "agent", text: reply() }), 300);
  };

  return (
    <div className={`mascot-host ask-widget${open ? " open" : ""}`} hidden={view === "upload" || onQuiz}>
      {open ? (
        <div className="ask-panel" role="dialog" aria-label={`Chat with ${name}`}>
          <div className="ask-head">
            <Mascot mood="idle" size={32} />
            <span className="ask-title">{name}</span>
            <button type="button" className="ask-close" aria-label="Close chat" onClick={closeChat}>✕</button>
          </div>
          <div className="ask-log" ref={logRef} aria-live="polite">
            <p className="ask-msg ask-agent">{GREETING}</p>
            {log.map((m, i) => <p key={i} className={`ask-msg ask-${m.from}`}>{m.text}</p>)}
          </div>
          <form className="ask-form" onSubmit={send}>
            <input ref={inputRef} type="text" placeholder="Ask about this topic…" aria-label="Message"
              value={draft} onChange={(e) => setDraft(e.target.value)} />
            <button type="submit" className="ask-send" aria-label="Send" disabled={!draft.trim()}>➤</button>
          </form>
        </div>
      ) : (
        // Mascot renders a <div>/<p> pair, not phrasing content, so this is technically invalid
        // inside a <button> — browsers and screen readers handle it fine, and aria-label carries
        // the accessible name regardless.
        <button ref={fabRef} type="button" className="ask-fab" aria-expanded={false} aria-label="Ask the mascot anything"
          onMouseEnter={() => setBubbleVisible(true)} onFocus={() => setBubbleVisible(true)}
          onClick={() => toggleChat(true)}>
          <Mascot mood="idle" size={56} message={bubbleVisible ? GREETING : undefined} />
        </button>
      )}
    </div>
  );
}
