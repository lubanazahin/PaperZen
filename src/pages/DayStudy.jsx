// ============================================================
// DayStudy – reading + AI notes for a single daily portion
// ============================================================
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getDay, markDayDone } from "../api/api";

const DayStudy = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [day, setDay] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [marking, setMarking] = useState(false);
  const [tab, setTab] = useState("text"); // "text" | "notes" | "quiz"

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getDay(id);
        setDay(data.day);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleDone = async () => {
    setMarking(true);
    try {
      const res = await markDayDone(id);
      setDay((d) => ({ ...d, status: "completed" }));
      alert(`✅ Day done! Overall progress: ${res.percent}% | Streak: ${res.streak} days 🔥`);
      navigate(-1);
    } catch (e) {
      alert("Failed: " + e.message);
    } finally {
      setMarking(false);
    }
  };

  if (loading) return <div className="centered"><div className="spinner" /></div>;
  if (error)   return <div className="page"><p className="error-box">{error}</p></div>;
  if (!day)    return null;

  const notes = day.notes || {};
  const hasNotes = notes.keyPoints?.length > 0;

  return (
    <div className="page">
      <button className="btn btn-ghost back-btn" onClick={() => navigate(-1)}>
        ← Back
      </button>

      {/* Day header */}
      <div className="plan-header-card">
        <div className="day-badge-row">
          <span className="day-pill">Day {day.dayNumber}</span>
          <span className={`badge ${day.status === "completed" ? "badge-green" : "badge-blue"}`}>
            {day.status === "completed" ? "✅ Completed" : "In Progress"}
          </span>
        </div>
        <h1>Pages {day.pageStart}–{day.pageEnd}</h1>
        <p className="subtitle">
          {day.pageEnd - day.pageStart + 1} pages · ~{day.wordCount?.toLocaleString()} words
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
            {t === "text" ? "📖 Text" : t === "notes" ? "📝 Notes" : "🧠 Quiz"}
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
              <p className="muted">
                {day.notesStatus === "pending"
                  ? "⏳ AI is generating notes in the background…"
                  : day.notesStatus === "failed"
                  ? "❌ Note generation failed. Make sure LLM_API_KEY is set."
                  : "No notes available."}
              </p>
            ) : (
              <>
                {notes.summary && (
                  <section className="note-section">
                    <h3>📋 Summary</h3>
                    <p>{notes.summary}</p>
                  </section>
                )}

                {notes.keyPoints?.length > 0 && (
                  <section className="note-section">
                    <h3>🔑 Key Points</h3>
                    <ul>
                      {notes.keyPoints.map((kp, i) => (
                        <li key={i}>{kp}</li>
                      ))}
                    </ul>
                  </section>
                )}

                {notes.terms?.length > 0 && (
                  <section className="note-section">
                    <h3>📚 Important Terms</h3>
                    <ul>
                      {notes.terms.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </section>
                )}

                {notes.questions?.length > 0 && (
                  <section className="note-section">
                    <h3>💡 Review Questions</h3>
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
          <QuizPanel questions={notes.mcq || []} />
        )}
      </div>

      {/* Mark done CTA */}
      {day.status !== "completed" && (
        <div className="cta-bar">
          <button className="btn btn-primary btn-full" onClick={handleDone} disabled={marking}>
            {marking ? "Saving…" : "✅ Mark Today's Reading Done"}
          </button>
        </div>
      )}
    </div>
  );
};

// ── Inline quiz component ────────────────────────────────────
const QuizPanel = ({ questions }) => {
  const [answers, setAnswers] = useState({});
  const [revealed, setRevealed] = useState(false);

  if (!questions || questions.length === 0) {
    return <p className="muted">No quiz questions yet. Complete more days to unlock the final quiz.</p>;
  }

  const score = Object.entries(answers).filter(
    ([i, a]) => a === questions[Number(i)]?.correctAnswer
  ).length;

  return (
    <div className="quiz-panel">
      {questions.map((q, i) => (
        <div key={i} className="quiz-question">
          <p className="q-text">{i + 1}. {q.question}</p>
          <div className="q-options">
            {q.options.map((opt) => {
              const chosen = answers[i] === opt;
              const correct = revealed && opt === q.correctAnswer;
              const wrong = revealed && chosen && opt !== q.correctAnswer;
              return (
                <button
                  key={opt}
                  className={`q-option ${chosen ? "q-option--chosen" : ""} ${correct ? "q-option--correct" : ""} ${wrong ? "q-option--wrong" : ""}`}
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
          🎯 You scored <strong>{score}/{questions.length}</strong>
        </div>
      )}
    </div>
  );
};

export default DayStudy;
