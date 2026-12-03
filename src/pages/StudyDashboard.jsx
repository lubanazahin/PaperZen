// ============================================================
// StudyDashboard – Standalone monochrome Black & White workspace
// ============================================================
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getDay } from "../api/api";
import "./StudyDashboard.css";

const DEFAULT_STUDY_DATA = {
  dayNumber: 4,
  totalDays: 7,
  percent: 57,
  keyConcepts: [
    "Training Data pairs input features with known ground-truth targets for model optimization.",
    "Loss Function quantifies prediction error to guide iterative parameter updates.",
    "Feature Representation captures measurable attributes that help generalize to unseen inputs.",
    "Generalization measures how accurately a trained model performs beyond its training set.",
  ],
  algorithmsOverview: [
    "Supervised learning learns from labeled input-output pairs to predict outcomes or categories.",
    "Unsupervised learning discovers hidden clusters or structure directly from unlabeled data.",
    "Supervised models optimize against target error; unsupervised models optimize similarity or density.",
  ],
  quiz: {
    question:
      "What is the primary difference between supervised and unsupervised learning?",
    options: [
      "Supervised learning uses labeled data, while unsupervised learning uses unlabeled data",
      "Supervised learning only works on images, while unsupervised learning only works on text",
      "Unsupervised learning requires manual answers for every prediction during training",
      "Supervised learning cannot make predictions on new, unseen examples",
    ],
    correctIndex: 0,
  },
};

const StudyDashboard = () => {
  const { id } = useParams();
  const [study, setStudy] = useState(DEFAULT_STUDY_DATA);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [checked, setChecked] = useState(false);

  // If a dayId route param is supplied, hydrate with live backend data
  useEffect(() => {
    if (!id) return;
    let active = true;

    getDay(id)
      .then((data) => {
        if (!active || !data?.day) return;
        const day = data.day;
        const apiQuiz =
          data.finalRecap?.quiz?.questions?.[0] || data.practiceQuiz?.[0];

        setStudy((prev) => ({
          ...prev,
          dayNumber: day.dayNumber || prev.dayNumber,
          keyConcepts:
            day.notes?.keyPoints?.length >= 2
              ? day.notes.keyPoints.slice(0, 4)
              : prev.keyConcepts,
          algorithmsOverview:
            day.notes?.terms?.length >= 2
              ? day.notes.terms.slice(0, 3)
              : prev.algorithmsOverview,
          quiz: apiQuiz
            ? {
                question: apiQuiz.question,
                options: apiQuiz.options,
                correctIndex: Math.max(
                  0,
                  apiQuiz.options.indexOf(apiQuiz.correctAnswer)
                ),
              }
            : prev.quiz,
        }));
      })
      .catch(() => {
        // Keep clean fallback state if unauthenticated or offline
      });

    return () => {
      active = false;
    };
  }, [id]);

  const isCorrect = selectedIndex === study.quiz.correctIndex;

  const handleSelect = (idx) => {
    setSelectedIndex(idx);
    setChecked(false);
  };

  const handleCheck = () => {
    if (selectedIndex === null) return;
    setChecked(true);
  };

  const handleResetQuiz = () => {
    setSelectedIndex(null);
    setChecked(false);
  };

  return (
    <main className="pz-sd-canvas">
      <section className="pz-sd-card" aria-label="PaperZen Study Workspace">
        {/* Top Progress Header */}
        <header className="pz-sd-progress-header">
          <div className="pz-sd-progress-label">
            Study Progress: Day {study.dayNumber} of {study.totalDays} ({study.percent}%)
          </div>
          <div
            className="pz-sd-progress-track"
            role="progressbar"
            aria-valuenow={study.percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="pz-sd-progress-fill"
              style={{ width: `${study.percent}%` }}
            />
          </div>
        </header>

        {/* Main 2-Column Split Grid */}
        <div className="pz-sd-grid">
          {/* Left Column — Generated Short Notes */}
          <div className="pz-sd-col-left">
            <h2 className="pz-sd-section-title">Generated Short Notes</h2>

            <div className="pz-sd-note-box">
              <h3 className="pz-sd-note-heading">Key Concepts</h3>
              <ul className="pz-sd-note-list">
                {study.keyConcepts.map((point, idx) => (
                  <li key={idx}>{point}</li>
                ))}
              </ul>
            </div>

            <div className="pz-sd-note-box">
              <h3 className="pz-sd-note-heading">Algorithms Overview</h3>
              <ul className="pz-sd-note-list">
                {study.algorithmsOverview.map((point, idx) => (
                  <li key={idx}>{point}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right Column — Quick Quiz */}
          <div className="pz-sd-col-right">
            <div className="pz-sd-quiz-header">
              <h2 className="pz-sd-quiz-title">Quick Quiz</h2>
              <button
                type="button"
                className="pz-sd-reset-btn"
                onClick={handleResetQuiz}
              >
                Reset
              </button>
            </div>

            <p className="pz-sd-question">{study.quiz.question}</p>

            <div className="pz-sd-options" role="radiogroup" aria-label="Quiz options">
              {study.quiz.options.map((option, idx) => {
                const selected = selectedIndex === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => handleSelect(idx)}
                    className={`pz-sd-pill ${
                      selected ? "pz-sd-pill--selected" : ""
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>

            {checked && (
              <div
                className={`pz-sd-feedback ${
                  isCorrect
                    ? "pz-sd-feedback--correct"
                    : "pz-sd-feedback--wrong"
                }`}
                role="status"
              >
                {isCorrect
                  ? "Correct. Supervised learning uses labeled pairs, while unsupervised learning discovers structure from unlabeled data."
                  : "Incorrect. Review the comparison between labeled and unlabeled data and try again."}
              </div>
            )}

            <button
              type="button"
              onClick={handleCheck}
              disabled={selectedIndex === null}
              className="pz-sd-submit"
            >
              Check Answer
            </button>
          </div>
        </div>

        {/* Bottom Footer */}
        <footer className="pz-sd-footer">
          <span className="pz-sd-footer-brand">PaperZen</span>
          <nav className="pz-sd-footer-links" aria-label="Footer links">
            <a href="#help" onClick={(e) => e.preventDefault()} className="pz-sd-footer-link">
              Help
            </a>
            <a href="#privacy" onClick={(e) => e.preventDefault()} className="pz-sd-footer-link">
              Privacy
            </a>
            <a href="#terms" onClick={(e) => e.preventDefault()} className="pz-sd-footer-link">
              Terms
            </a>
          </nav>
        </footer>
      </section>
    </main>
  );
};

export default StudyDashboard;
