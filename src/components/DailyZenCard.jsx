// ============================================================
// DailyZenCard – Unlocked achievement card when reading + quiz pass
// ============================================================
import { getZenStage } from "../lib/zenGrowth";

const DailyZenCard = ({ card, onShare, onContinue }) => {
  if (!card) return null;

  const stageInfo = getZenStage(card.streak || 0, card.completionPercent || 0);

  return (
    <div className="daily-zen-card" role="region" aria-label="Unlocked Daily Zen Card">
      <div className="dzc-header">
        <span className="dzc-badge">🌸 Daily Zen Card Unlocked</span>
        <span className="dzc-stage">
          Stage {stageInfo.stage} · {stageInfo.name}
        </span>
      </div>

      <h3 className="dzc-title">{card.title || "Daily Study Complete"}</h3>
      <p className="dzc-sub">
        Day {card.dayNumber || 1} reading completed &amp; daily quiz passed!
      </p>

      <div className="dzc-stats">
        <div className="dzc-stat">
          <span className="dzc-stat-label">Streak</span>
          <span className="dzc-stat-val">
            🔥 {card.streak || 1} {(card.streak || 1) === 1 ? "day" : "days"}
          </span>
        </div>
        <div className="dzc-stat">
          <span className="dzc-stat-label">Quiz Accuracy</span>
          <span className="dzc-stat-val">🎯 {card.quizAccuracy ?? 100}%</span>
        </div>
        <div className="dzc-stat">
          <span className="dzc-stat-label">Progress</span>
          <span className="dzc-stat-val">📈 {card.completionPercent ?? 0}%</span>
        </div>
      </div>

      <div className="dzc-actions">
        <button type="button" className="btn btn-primary" onClick={onShare}>
          ✨ Share Milestone
        </button>
        {onContinue && (
          <button type="button" className="btn btn-outline dzc-back" onClick={onContinue}>
            Back to Plan
          </button>
        )}
      </div>
    </div>
  );
};

export default DailyZenCard;
