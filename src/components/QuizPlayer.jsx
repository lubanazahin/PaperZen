// ============================================================
// QuizPlayer – interactive MCQ / True-False quiz with instant feedback,
// source context, keyboard shortcuts and a "Review Mistakes" round.
// ============================================================
import { useEffect, useMemo, useState } from "react";
import { hapticTap } from "../lib/haptics";

const TYPE_LABEL = { blank: "Fill in the blank", tf: "True / False" };

const highlightAnswer = (text, answer) => {
  if (!text || !answer || answer === "True" || answer === "False") return text;
  const idx = text.toLowerCase().indexOf(answer.toLowerCase());
  if (idx < 0) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="qz-mark">{text.slice(idx, idx + answer.length)}</mark>
      {text.slice(idx + answer.length)}
    </>
  );
};

const QuizPlayer = ({ questions, onComplete }) => {
  const [mode, setMode] = useState("full"); // "full" | "review"
  const [queue, setQueue] = useState(() => questions.map((q) => q.id));
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState(null);
  const [results, setResults] = useState({}); // question id -> answered correctly?
  const [finished, setFinished] = useState(false);

  const byId = useMemo(() => Object.fromEntries((questions || []).map((q) => [q.id, q])), [questions]);

  const current = byId[queue[index]];
  const answered = choice !== null;
  const correctCount = questions.filter((q) => results[q.id] === true).length;
  const mistakeIds = questions.filter((q) => results[q.id] === false).map((q) => q.id);
  const percent = Math.round((correctCount / questions.length) * 100);

  const select = (opt) => {
    if (answered || finished || !current) return;
    hapticTap(10);
    setChoice(opt);
    setResults((r) => ({ ...r, [current.id]: opt === current.correctAnswer }));
  };

  const next = () => {
    if (!answered) return;
    if (index + 1 < queue.length) {
      setIndex((i) => i + 1);
      setChoice(null);
    } else {
      setFinished(true);
      onComplete?.({
        percent,
        correctCount,
        total: questions.length,
        passed: percent >= 60,
      });
    }
  };

  const startReview = () => {
    if (!mistakeIds.length) return;
    setMode("review");
    setQueue(mistakeIds);
    setIndex(0);
    setChoice(null);
    setFinished(false);
  };

  const restart = () => {
    setMode("full");
    setQueue(questions.map((q) => q.id));
    setIndex(0);
    setChoice(null);
    setResults({});
    setFinished(false);
  };

  useEffect(() => {
    if (finished || !current) return;
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Enter") {
        if (e.target?.tagName === "BUTTON") return; // let focused buttons handle Enter themselves
        if (answered) {
          e.preventDefault();
          next();
        }
        return;
      }
      const n = parseInt(e.key, 10);
      if (!answered && n >= 1 && n <= current.options.length) {
        e.preventDefault();
        select(current.options[n - 1]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!questions || questions.length === 0) {
    return <p className="muted">No quiz questions yet. Complete more days to unlock the final quiz.</p>;
  }

  if (finished) {
    const reviewRound = mode === "review";
    return (
      <div className="quiz-player">
        <div className="qz-finish">
          <div className="qz-ring" style={{ "--pct": percent }}>
            <span>{percent}%</span>
          </div>
          <h3 className="qz-finish-title">
            {reviewRound
              ? mistakeIds.length === 0
                ? "All mistakes fixed! 🎉"
                : `${mistakeIds.length} still to review`
              : percent >= 80
              ? "Excellent work! 🏆"
              : percent >= 50
              ? "Good progress 👍"
              : "Keep going — review and retry 💪"}
          </h3>
          <p className="muted">
            {correctCount} of {questions.length} correct
          </p>
          <div className="qz-finish-actions">
            {mistakeIds.length > 0 && (
              <button type="button" className="btn btn-primary" onClick={startReview}>
                🔁 Review Mistakes ({mistakeIds.length})
              </button>
            )}
            <button type="button" className="btn btn-outline" onClick={restart}>
              ↺ Restart full quiz
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isCorrect = answered && choice === current.correctAnswer;
  const stepStatus = (qid, i) => {
    if (i === index) return "current";
    if (results[qid] === true) return "ok";
    if (results[qid] === false) return "bad";
    return "todo";
  };

  return (
    <div className="quiz-player">
      <div className="qz-topbar">
        <span className="qz-mode">
          {mode === "review" ? "🔁 Review mistakes" : "🧠 Quiz"}
        </span>
        <span className="qz-score">✅ {correctCount}/{questions.length}</span>
      </div>

      <ol className="qz-stepper" aria-label="Question progress">
        {queue.map((qid, i) => (
          <li key={qid} className={`qz-step qz-step--${stepStatus(qid, i)}`}>
            <span className="qz-step-dot">{i + 1}</span>
          </li>
        ))}
      </ol>
      <div className="qz-progress-label">
        Question {index + 1} of {queue.length}
      </div>

      <div className="qz-card" key={`${mode}-${index}`}>
        <div className="qz-meta">
          <span className="qz-type">{TYPE_LABEL[current.type] || "Question"}</span>
          {current.category && <span className="qz-cat">{current.category}</span>}
        </div>

        <p className="qz-question">
          {current.type === "tf" ? (
            <>
              <span className="qz-tf-prompt">True or false?</span> {current.question}
            </>
          ) : (
            current.question
          )}
        </p>

        <div className="qz-options" role="listbox" aria-label="Answer options">
          {current.options.map((opt, i) => {
            const isAnswer = opt === current.correctAnswer;
            const chosen = choice === opt;
            const cls = [
              "qz-opt",
              answered && isAnswer && "qz-opt--correct",
              answered && chosen && !isAnswer && "qz-opt--wrong",
              answered && !chosen && !isAnswer && "qz-opt--dim",
            ]
              .filter(Boolean)
              .join(" ");
            return (
              <button
                key={opt}
                type="button"
                role="option"
                aria-selected={chosen}
                className={cls}
                onClick={() => select(opt)}
                disabled={answered}
              >
                <kbd className="qz-kbd">{i + 1}</kbd>
                <span className="qz-opt-text">{opt}</span>
                {answered && isAnswer && <span className="qz-opt-icon">✓</span>}
                {answered && chosen && !isAnswer && <span className="qz-opt-icon">✕</span>}
              </button>
            );
          })}
        </div>

        {answered && (
          <div className="qz-feedback-wrap">
            <div className={`qz-feedback ${isCorrect ? "qz-feedback--ok" : "qz-feedback--bad"}`}>
              {isCorrect ? "🎉 Correct!" : `Not quite — the answer is “${current.correctAnswer}”.`}
            </div>
            <aside className="qz-source">
              <div className="qz-source-head">📄 Source context</div>
              <p className="qz-source-text">
                {highlightAnswer(current.explanation, current.correctAnswer)}
              </p>
            </aside>
          </div>
        )}
      </div>

      <div className="qz-footer">
        <span className="qz-hint">Keys: 1–{current.options.length} to answer · Enter for next</span>
        <button
          type="button"
          className="btn btn-primary qz-next"
          onClick={next}
          disabled={!answered}
        >
          {index + 1 < queue.length ? "Next →" : "See results"}
        </button>
      </div>
    </div>
  );
};

export default QuizPlayer;
