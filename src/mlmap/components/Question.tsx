// An exam question, in the side panel or the lecture reader: question, answer on demand, ← → through its siblings.
import { COURSE_NAMES, QUESTIONS, box, courseShort, lecByKey, qItem, splitQuestion } from "../data";
import { inline, renderRich } from "../markdown";
import { closeQuestion, select, stepQuestion, toggleAnswer, useStore, type QuestionView } from "../store";
import { Html, Rich } from "./Html";

export function Question({ v }: { v: QuestionView }) {
  const answerShown = useStore((s) => s.answerShown);
  const key = v.keys[v.idx] ?? "";
  const [course = "", qid = ""] = key.split(":");
  const item = qItem.get(key);
  if (!item) return null;
  const full = QUESTIONS?.[course]?.[qid];
  const { title, exam } = splitQuestion(item.md);
  const node = box(v.nodeId);
  const lec = v.lecKey ? lecByKey.get(v.lecKey) : undefined;
  const back = lec ? `${courseShort(lec.course)} ${lec.no}`.trim() || lec.title : node.label;

  return (
    <>
      <div className="q-nav">
        <button className="btn" onClick={closeQuestion}>← {back}</button>
        <span className="q-pos">
          <button className="icon-btn" disabled={v.idx <= 0} onClick={() => stepQuestion(-1)} aria-label="Previous question">‹</button>
          {" "}{v.idx + 1} / {v.keys.length}{" "}
          <button className="icon-btn" disabled={v.idx >= v.keys.length - 1} onClick={() => stepQuestion(1)} aria-label="Next question">›</button>
        </span>
      </div>
      <p className="crumbs">
        {COURSE_NAMES[course]}
        {exam && <> · 📄 <Html html={inline(exam)} /></>}
        {lec && <> · <a href={`#${node.id}`} onClick={(e) => { e.preventDefault(); select(node.id, { center: true }); }}>{node.label}</a></>}
      </p>
      <h2 className="q-title"><span className="qid">{qid}</span> <Html html={inline(full ? full.title : title)} /></h2>
      {full ? (
        <>
          {full.source && <p className="type">{full.source}</p>}
          <Rich html={renderRich(full.q)} />
          {full.a ? (
            <>
              <button className="btn btn-primary" onClick={toggleAnswer}>{answerShown ? "Antwort verbergen" : "Antwort anzeigen"}</button>
              <Rich className="answer" html={renderRich(full.a)} hiddenWhen={!answerShown} />
            </>
          ) : <p className="none">No answer in the question file.</p>}
        </>
      ) : (
        <p className="none">Question text not available. Run <code>npm run content</code> with the data folder linked to generate <code>js/questions.js</code>.</p>
      )}
    </>
  );
}
