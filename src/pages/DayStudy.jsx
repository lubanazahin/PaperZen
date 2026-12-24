// ============================================================
// DayStudy – reading + local (pure JS) study notes for a single daily portion
// ============================================================
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getDay, getPlan, markDayDone } from "../api/api";
import { buildNotes } from "../lib/noteEngine";
import {
  QUIZ_PASS_THRESHOLD,
  getDailyZenCard,
  getQuizResult,
  saveQuizResult,
  unlockDailyZenCard,
} from "../lib/zenGrowth";
import { hapticSuccess } from "../lib/haptics";
import { usePwaInstall } from "../providers/pwa-context";
import NotesViewer from "../components/NotesViewer";
import QuizPlayer from "../components/QuizPlayer";
import Flashcards from "../components/Flashcards";
import PomodoroTimer from "../components/PomodoroTimer";
import ZenCelebration from "../components/ZenCelebration";
import DailyZenCard from "../components/DailyZenCard";
import ShareMilestoneModal from "../components/ShareMilestoneModal";

const TAB_LABEL = {
  text: "📖 Text",
  notes: "📝 Notes",
  cards: "🃏 Cards",
  quiz: "🧠 Quiz",
};

const DayStudy = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [day, setDay] = useState(null);
  const [planMeta, setPlanMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [marking, setMarking] = useState(false);
  const [tab, setTab] = useState("text"); // "text" | "notes" | "cards" | "quiz"

  const { triggerSmartPrompt } = usePwaInstall();
  const [quizResult, setQuizResult] = useState(() => getQuizResult(id));
  const [zenCard, setZenCard] = useState(() => getDailyZenCard(id));
  const [celebrating, setCelebrating] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const localNotes = useMemo(
    () => (day?.extractedText ? buildNotes(day.extractedText) : null),
    [day?.extractedText]
  );

  const quizQuestions = useMemo(() => {
    const notes = day?.notes || {};
    return localNotes?.mcq?.length ? localNotes.mcq : notes.mcq || [];
  }, [localNotes, day?.notes]);

  useEffect(() => {
    setQuizResult(getQuizResult(id));
    setZenCard(getDailyZenCard(id));

    const load = async () => {
      try {
        const data = await getDay(id);
        setDay(data.day);
        if (data.day?.planId) {
          getPlan(data.day.planId)
            .then((pData) => setPlanMeta(pData))
            .catch(() => {});
        }
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const tryUnlockZenCard = useCallback(
    ({
      isReadingDone,
      qResult,
      streakOverride,
      percentOverride,
      dayObj,
    }) => {
      const targetDay = dayObj || day;
      if (!targetDay || !isReadingDone) return;

      const hasQuiz = quizQuestions.length > 0;
      const passedQuiz = !hasQuiz || Boolean(qResult?.passed);
      if (!passedQuiz) return;

      const streak =
        streakOverride ?? planMeta?.progress?.streak ?? zenCard?.streak ?? 1;
      const completionPercent =
        percentOverride ??
        planMeta?.plan?.progressPercent ??
        zenCard?.completionPercent ??
        0;
      const quizAccuracy = qResult?.bestPercent ?? qResult?.percent ?? 100;

      const unlocked = unlockDailyZenCard({
        dayId: id,
        planId: targetDay.planId,
        title: planMeta?.plan?.title || `Day ${targetDay.dayNumber} Study`,
        dayNumber: targetDay.dayNumber,
        streak,
        quizAccuracy,
        completionPercent,
      });

      setZenCard(unlocked);
      setCelebrating(true);
      hapticSuccess();
    },
    [day, id, planMeta, quizQuestions.length, zenCard]
  );

  const handleQuizComplete = (result) => {
    const saved = saveQuizResult(id, result);
    setQuizResult(saved);

    if (saved?.passed && day?.status === "completed") {
      tryUnlockZenCard({ isReadingDone: true, qResult: saved });
    }
    setTimeout(() => triggerSmartPrompt("quiz"), 900);
  };

  const handleDone = async () => {
    setMarking(true);
    try {
      const res = await markDayDone(id);
      const updatedDay = { ...day, status: "completed" };
      setDay(updatedDay);

      const hasQuiz = quizQuestions.length > 0;
      const passedQuiz = !hasQuiz || Boolean(quizResult?.passed);

      if (passedQuiz) {
        tryUnlockZenCard({
          isReadingDone: true,
          qResult: quizResult,
          streakOverride: res.streak,
          percentOverride: res.percent,
          dayObj: updatedDay,
        });
      } else {
        setTab("quiz");
      }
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
  const readingDone = day.status === "completed";
  const quizPassed = quizQuestions.length === 0 || Boolean(quizResult?.passed);

  return (
    <div className="page">
      <ZenCelebration
        active={celebrating}
        onComplete={() => setCelebrating(false)}
      />

      <button className="btn btn-ghost back-btn" onClick={() => navigate(-1)}>
        ← Back
      </button>

      {/* Day header */}
      <div className="plan-header-card">
        <div className="day-badge-row">
          <span className="day-pill">Day {day.dayNumber}</span>
          <span className={`badge ${readingDone ? "badge-green" : "badge-blue"}`}>
            {readingDone ? "✅ Reading Done" : "In Progress"}
          </span>
          {quizQuestions.length > 0 && (
            <span className={`badge ${quizResult?.passed ? "badge-green" : "badge-gray"}`}>
              {quizResult?.passed
                ? `🎯 Quiz Passed (${quizResult.bestPercent}%)`
                : `🧠 Quiz: ${QUIZ_PASS_THRESHOLD}%+ to unlock Zen Card`}
            </span>
          )}
        </div>
        <h1>
          {planMeta?.plan?.title ? `${planMeta.plan.title} · ` : ""}
          Pages {day.pageStart}–{day.pageEnd}
        </h1>
        <p className="subtitle">
          {day.pageEnd - day.pageStart + 1} pages · ~{day.wordCount?.toLocaleString()} words
        </p>
      </div>

      {/* Unlocked Daily Zen Card */}
      {zenCard && (
        <DailyZenCard
          card={zenCard}
          onShare={() => setShareOpen(true)}
          onContinue={() => navigate(-1)}
        />
      )}

      {/* Prompt to finish quiz if reading is done but quiz isn't passed yet */}
      {readingDone && !quizPassed && (
        <div className="zen-unlock-hint">
          <span>
            🌿 Reading complete! Pass the daily quiz ({QUIZ_PASS_THRESHOLD}%+) to
            trigger your celebration and unlock today&apos;s <strong>Daily Zen Card</strong>.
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
        {["text", "notes", "cards", "quiz"].map((t) => (
          <button
            key={t}
            className={`tab-btn ${tab === t ? "tab-btn--active" : ""}`}
            onClick={() => setTab(t)}
          >
            {TAB_LABEL[t]}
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
          localNotes ? (
            <NotesViewer key={id} notes={localNotes} storageId={id} />
          ) : (
            <div className="notes-panel">
              <p className="muted">No text extracted for this portion.</p>
            </div>
          )
        )}

        {tab === "cards" && (
          <Flashcards key={id} cards={localNotes?.flashcards || []} storageId={id} />
        )}

        {tab === "quiz" && (
          <QuizPlayer
            key={id}
            questions={quizQuestions}
            onComplete={handleQuizComplete}
          />
        )}
      </div>

      <PomodoroTimer />

      {/* Mark done CTA */}
      {day.status !== "completed" && (
        <div className="cta-bar">
          <button className="btn btn-primary btn-full" onClick={handleDone} disabled={marking}>
            {marking ? "Saving…" : "✅ Mark Today's Reading Done"}
          </button>
        </div>
      )}

      <ShareMilestoneModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title={zenCard?.title || planMeta?.plan?.title || `Day ${day.dayNumber} Study`}
        streak={zenCard?.streak ?? planMeta?.progress?.streak ?? 1}
        quizAccuracy={zenCard?.quizAccuracy ?? quizResult?.bestPercent ?? 100}
        completionPercent={
          zenCard?.completionPercent ?? planMeta?.plan?.progressPercent ?? 0
        }
      />
    </div>
  );
};

export default DayStudy;
