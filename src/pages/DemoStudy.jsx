// ============================================================
// DemoStudy – Instant "Try Without Login" Sample Study Workspace
// ============================================================
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { DEMO_DAY, DEMO_PLAN, DEMO_QUIZ } from "../lib/demoData";
import { buildNotes } from "../lib/noteEngine";
import { hapticSuccess, hapticTap } from "../lib/haptics";
import { QUIZ_PASS_THRESHOLD } from "../lib/zenGrowth";
import { usePwaInstall } from "../providers/pwa-context";
import NotesViewer from "../components/NotesViewer";
import Flashcards from "../components/Flashcards";
import QuizPlayer from "../components/QuizPlayer";
import ConceptMap from "../components/ConceptMap";
import ZenCelebration from "../components/ZenCelebration";
import DailyZenCard from "../components/DailyZenCard";
import ShareMilestoneModal from "../components/ShareMilestoneModal";

const DEMO_TABS = [
  { id: "notes", label: "📝 Notes" },
  { id: "map", label: "🗺️ Concept Map" },
  { id: "cards", label: "🃏 Cards" },
  { id: "quiz", label: "🧠 Quiz (5)" },
  { id: "text", label: "📖 Text" },
];

const DemoStudy = () => {
  const { triggerSmartPrompt } = usePwaInstall();
  const [tab, setTab] = useState("notes");
  const [readingDone, setReadingDone] = useState(false);
  const [quizResult, setQuizResult] = useState(null);
  const [celebrating, setCelebrating] = useState(false);
  const [zenCard, setZenCard] = useState(null);
  const [shareOpen, setShareOpen] = useState(false);

  const localNotes = useMemo(
    () => buildNotes(DEMO_DAY.extractedText),
    []
  );

  const unlockCard = (qRes) => {
    const accuracy = qRes?.percent ?? 100;
    const card = {
      dayId: DEMO_DAY._id,
      planId: DEMO_PLAN._id,
      title: DEMO_PLAN.title,
      dayNumber: DEMO_DAY.dayNumber,
      streak: DEMO_PLAN.streak + 1,
      quizAccuracy: accuracy,
      completionPercent: 57,
    };
    setZenCard(card);
    setCelebrating(true);
    hapticSuccess();
  };

  const handleQuizComplete = (result) => {
    setQuizResult(result);
    if (result.passed && readingDone) {
      unlockCard(result);
    }
    setTimeout(() => {
      triggerSmartPrompt("quiz");
    }, 900);
  };

  const handleMarkDemoDone = () => {
    hapticTap(10);
    setReadingDone(true);
    if (quizResult?.passed) {
      unlockCard(quizResult);
    } else {
      setTab("quiz");
    }
  };

  return (
    <div className="page">
      <ZenCelebration
        active={celebrating}
        onComplete={() => setCelebrating(false)}
      />

      {/* Live Demo Banner */}
      <div className="demo-banner">
        <div>
          <span className="demo-pill">✨ Live Interactive Demo · No Sign-Up</span>
          <p className="demo-banner-text">
            Explore AI-generated notes, flashcards, a concept map, and a 5-question quiz.
          </p>
        </div>
        <Link to="/register" className="btn btn-primary btn-sm">
          Create Free Account →
        </Link>
      </div>

      {/* Header card */}
      <div className="plan-header-card">
        <div className="day-badge-row">
          <span className="day-pill">Day {DEMO_DAY.dayNumber} of {DEMO_PLAN.daysToFinish}</span>
          <span className={`badge ${readingDone ? "badge-green" : "badge-blue"}`}>
            {readingDone ? "✅ Reading Done" : "In Progress"}
          </span>
          {quizResult && (
            <span className={`badge ${quizResult.passed ? "badge-green" : "badge-gray"}`}>
              🎯 Quiz: {quizResult.percent}%
            </span>
          )}
        </div>
        <h1>{DEMO_PLAN.title}</h1>
        <p className="subtitle">
          Pages {DEMO_DAY.pageStart}–{DEMO_DAY.pageEnd} · ~{DEMO_DAY.wordCount.toLocaleString()} words · 🔥 {DEMO_PLAN.streak}-day streak
        </p>
      </div>

      {zenCard && (
        <DailyZenCard
          card={zenCard}
          onShare={() => setShareOpen(true)}
        />
      )}

      {readingDone && !quizResult?.passed && (
        <div className="zen-unlock-hint">
          <span>
            🌿 Reading complete! Score {QUIZ_PASS_THRESHOLD}%+ on the 5-question quiz
            to unlock your <strong>Daily Zen Card</strong>.
          </span>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setTab("quiz")}
          >
            Take Quiz →
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="tab-bar">
        {DEMO_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`tab-btn ${tab === t.id ? "tab-btn--active" : ""}`}
            onClick={() => {
              hapticTap(10);
              setTab(t.id);
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="tab-content">
        {tab === "notes" && (
          <NotesViewer notes={localNotes} storageId={DEMO_DAY._id} />
        )}
        {tab === "map" && <ConceptMap />}
        {tab === "cards" && (
          <Flashcards cards={localNotes.flashcards || []} storageId={DEMO_DAY._id} />
        )}
        {tab === "quiz" && (
          <QuizPlayer questions={DEMO_QUIZ} onComplete={handleQuizComplete} />
        )}
        {tab === "text" && (
          <div className="text-panel">
            <pre className="extracted-text">{DEMO_DAY.extractedText}</pre>
          </div>
        )}
      </div>

      {!readingDone && (
        <div className="cta-bar">
          <button
            type="button"
            className="btn btn-primary btn-full"
            onClick={handleMarkDemoDone}
          >
            ✅ Mark Today&apos;s Reading Done
          </button>
        </div>
      )}

      <ShareMilestoneModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title={DEMO_PLAN.title}
        streak={zenCard?.streak ?? DEMO_PLAN.streak}
        quizAccuracy={zenCard?.quizAccuracy ?? quizResult?.percent ?? 100}
        completionPercent={zenCard?.completionPercent ?? DEMO_PLAN.progressPercent}
      />
    </div>
  );
};

export default DemoStudy;
