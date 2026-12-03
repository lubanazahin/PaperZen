// ============================================================
// DayStudy – reading + study notes + quiz for a daily portion
// ============================================================
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getDay, markDayDone, retryDayNotes } from "../api/api";

const countWords = (text) =>
  text ? text.trim().split(/\s+/).filter(Boolean).length : 0;

const DayStudy = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [day, setDay] = useState(null);
  const [finalRecap, setFinalRecap] = useState(null);
  const [practiceQuiz, setPracticeQuiz] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [marking, setMarking] = useState(false);
  const [retryingNotes, setRetryingNotes] = useState(false);
  const [tab, setTab] = useState("text"); // "text" | "notes" | "quiz"

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const data = await getDay(id);
        if (!active) return;
        setDay(data.day);
        setFinalRecap(data.finalRecap || null);
        setPracticeQuiz(data.practiceQuiz || []);
      } catch (e) {
        if (!active) return;
        setError(e.message);
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [id]);

  const notesStatus = day?.notesStatus;

  // Poll while notes are generating
  useEffect(() => {
    if (notesStatus !== "pending") return;

    const timer = setInterval(async () => {
      try {
        const data = await getDay(id);
        setDay(data.day);
        if (data.finalRecap) setFinalRecap(data.finalRecap);
        if (data.practiceQuiz) setPracticeQuiz(data.practiceQuiz);
      } catch {
        // Ignore transient polling errors
      }
    }, 5000);

    return () => clearInterval(timer);
  }, [id, notesStatus]);

  const handleDone = async () => {
    setMarking(true);
    try {
      const res = await markDayDone(id);
      setDay((d) => ({ ...d, status: "completed" }));
      alert(
        `Day completed. Progress: ${res.percent}% | Streak: ${res.streak} days`
      );
      navigate(-1);
    } catch (e) {
      alert("Failed: " + e.message);
    } finally {
      setMarking(false);
    }
  };

  const handleRetryNotes = async () => {
    setRetryingNotes(true);
    try {
      const res = await retryDayNotes(id);
      if (res.day) setDay(res.day);
    } catch (e) {
      setDay((prev) =>
        prev ? { ...prev, notesStatus: "failed", notesError: e.message } : prev
      );
    } finally {
      setRetryingNotes(false);
    }
  };

  if (loading) return <div className="centered"><div className="spinner" /></div>;
  if (error) return <div className="page"><p className="error-box">{error}</p></div>;
  if (!day) return null;

  const notes = day.notes || {};
  const hasNotes =
    Boolean(notes.summary) ||
    notes.keyPoints?.length > 0 ||
    notes.terms?.length > 0 ||
    notes.questions?.length > 0;
  const wordCount = day.wordCount ?? countWords(day.extractedText);
  const quizQuestions =
    finalRecap?.quiz?.questions ||
    (practiceQuiz.length > 0 ? practiceQuiz : notes.mcq || []);

  return (
    <div className="page">
      <button className="btn btn-ghost back-btn" onClick={() => navigate(-1)}>
        Back
      </button>

      {/* Day header */}
      <div className="plan-header-card">
        <div className="day-badge-row">
          <span className="day-pill">Day {day.dayNumber}</span>
          <span
            className={`badge ${
              day.status === "completed" ? "badge-green" : "badge-blue"
            }`}
          >
            {day.status === "completed" ? "Completed" : "In Progress"}
          </span>
        </div>
        <h1>
          Pages {day.pageStart}-{day.pageEnd}
        </h1>
        <p className="subtitle">
          {day.pageEnd - day.pageStart + 1} pages · ~{wordCount.toLocaleString()} words
        </p>
      </div>

      {/* Tabs */}
      <div className="tab-bar">
        {["text", "notes", "quiz"].map((t) => (
          <button
            key={t}
            className={`tab-btn ${tab === t ? "tab-btn--active" : ""}`}
            onClick={() => setTab(t)}
          >
            {t === "text" ? "Text" : t === "notes" ? "Notes" : "Quiz"}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="tab-content">
        {tab === "text" && (
          <div className="text-panel">
            {day.extractedText ? (
              <pre className="extracted-text">{day.extractedText}</pre>
            ) : (
              <p className="muted">No text extracted for this portion.</p>
            )}
          </div>
        )}

        {tab === "notes" && (
          <div className="notes-panel">
            {!hasNotes ? (
              <div>
                <p className="muted">
                  {day.notesStatus === "pending"
                    ? "Generating study notes..."
                    : day.notesStatus === "failed"
                    ? `Note generation failed${day.notesError ? `: ${day.notesError}` : "."}`
                    : "No notes available for this portion."}
                </p>
                {day.extractedText && (day.notesStatus === "failed" || !hasNotes) && (
                  <button
                    className="btn btn-outline btn-sm"
                    style={{ marginTop: "12px" }}
                    onClick={handleRetryNotes}
                    disabled={retryingNotes}
                  >
                    {retryingNotes ? "Generating..." : "Generate Notes"}
                  </button>
                )}
              </div>
            ) : (
              <>
                {notes.summary && (
                  <section className="note-section">
                    <h3>Summary</h3>
                    <p>{notes.summary}</p>
                  </section>
                )}

                {notes.keyPoints?.length > 0 && (
                  <section className="note-section">
                    <h3>Key Points</h3>
                    <ul>
                      {notes.keyPoints.map((kp, i) => (
                        <li key={i}>{kp}</li>
                      ))}
                    </ul>
                  </section>
                )}

                {notes.terms?.length > 0 && (
                  <section className="note-section">
                    <h3>Important Terms</h3>
                    <ul>
                      {notes.terms.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </section>
                )}

                {notes.concepts?.length > 0 && (
                  <section className="note-section">
                    <h3>Core Concepts</h3>
                    <ul>
                      {notes.concepts.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </section>
                )}

                {notes.examples?.length > 0 && (
                  <section className="note-section">
                    <h3>Examples</h3>
                    <ul>
                      {notes.examples.map((ex, i) => (
                        <li key={i}>{ex}</li>
                      ))}
                    </ul>
                  </section>
                )}

                {notes.questions?.length > 0 && (
                  <section className="note-section">
                    <h3>Review Questions</h3>
                    <ol>
                      {notes.questions.map((q, i) => (
                        <li key={i}>{q}</li>
                      ))}
                    </ol>
                  </section>
                )}
              </>
            )}
          </div>
        )}

        {tab === "quiz" && (
          <QuizPanel recap={finalRecap?.recap} questions={quizQuestions} />
        )}
      </div>

      {/* Mark done CTA */}
      {day.status !== "completed" && (
        <div className="cta-bar">
          <button
            className="btn btn-primary btn-full"
            onClick={handleDone}
            disabled={marking}
          >
            {marking ? "Saving..." : "Mark Today's Reading Done"}
          </button>
        </div>
      )}
    </div>
  );
};

// ── Inline quiz component ────────────────────────────────────
const QuizPanel = ({ recap, questions }) => {
  const [answers, setAnswers] = useState({});
  const [revealed, setRevealed] = useState(false);

  if (!questions || questions.length === 0) {
    return (
      <div className="quiz-panel">
        {recap && (
          <section className="note-section">
            <h3>Final Recap</h3>
            <p>{recap}</p>
          </section>
        )}
        <p className="muted">
          No quiz questions yet for this portion.
        </p>
      </div>
    );
  }

  const score = Object.entries(answers).filter(
    ([i, a]) => a === questions[Number(i)]?.correctAnswer
  ).length;

  return (
    <div className="quiz-panel">
      {recap && (
        <section className="note-section">
          <h3>Final Recap</h3>
          <p>{recap}</p>
        </section>
      )}

      {questions.map((q, i) => (
        <div key={i} className="quiz-question">
          <p className="q-text">
            {i + 1}. {q.question}
          </p>
          <div className="q-options">
            {q.options.map((opt) => {
              const chosen = answers[i] === opt;
              const correct = revealed && opt === q.correctAnswer;
              const wrong = revealed && chosen && opt !== q.correctAnswer;
              return (
                <button
                  key={opt}
                  className={`q-option ${chosen ? "q-option--chosen" : ""} ${
                    correct ? "q-option--correct" : ""
                  } ${wrong ? "q-option--wrong" : ""}`}
                  onClick={() => setAnswers((a) => ({ ...a, [i]: opt }))}
                  disabled={revealed}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {!revealed ? (
        <button className="btn btn-primary" onClick={() => setRevealed(true)}>
          Submit Quiz
        </button>
      ) : (
        <div className="quiz-result">
          Score: <strong>{score}/{questions.length}</strong>
        </div>
      )}
    </div>
  );
};

export default DayStudy;
