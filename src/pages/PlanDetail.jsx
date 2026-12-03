// ============================================================
// PlanDetail – overview of one plan + list of daily portions
// ============================================================
import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  getPlan,
  getDaysForPlan,
  markDayDone,
  redistributePlan,
} from "../api/api";

const countWords = (text) =>
  text ? text.trim().split(/\s+/).filter(Boolean).length : 0;

const PlanDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [plan, setPlan] = useState(null);
  const [progress, setProgress] = useState(null);
  const [days, setDays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rebalancing, setRebalancing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const [planData, daysData] = await Promise.all([
          getPlan(id),
          getDaysForPlan(id),
        ]);
        if (!active) return;
        setPlan(planData.plan);
        setProgress(planData.progress || null);
        setDays(daysData.days || []);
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

  const handleDone = async (dayId) => {
    try {
      const res = await markDayDone(dayId);
      setDays((prev) =>
        prev.map((d) =>
          d._id === dayId ? { ...d, status: "completed" } : d
        )
      );
      if (plan) {
        setPlan((p) => ({ ...p, progressPercent: res.percent }));
      }
      if (res.progress) {
        setProgress(res.progress);
      }
    } catch (e) {
      alert("Could not mark done: " + e.message);
    }
  };

  const handleRedistribute = async () => {
    if (
      !window.confirm(
        "Re-split all remaining undone pages evenly starting from today?"
      )
    ) {
      return;
    }
    setRebalancing(true);
    try {
      const res = await redistributePlan(id);
      if (res.plan) setPlan(res.plan);
      if (res.dailyPortions) setDays(res.dailyPortions);
    } catch (e) {
      alert("Could not rebalance plan: " + e.message);
    } finally {
      setRebalancing(false);
    }
  };

  if (loading) return <div className="centered"><div className="spinner" /></div>;
  if (error) return <div className="page"><p className="error-box">{error}</p></div>;
  if (!plan) return null;

  const pct = progress?.percent ?? plan.progressPercent ?? 0;
  const streak = progress?.streak ?? 0;
  const hasPending = days.some((d) => d.status !== "completed");

  return (
    <div className="page">
      <button className="btn btn-ghost back-btn" onClick={() => navigate("/dashboard")}>
        Back
      </button>

      {/* Plan header */}
      <div className="plan-header-card">
        <div className="page-header" style={{ marginBottom: "8px" }}>
          <h1>{plan.title}</h1>
          {hasPending && (
            <button
              className="btn btn-outline btn-sm"
              onClick={handleRedistribute}
              disabled={rebalancing}
            >
              {rebalancing ? "Rebalancing..." : "Rebalance"}
            </button>
          )}
        </div>

        <div className="plan-meta">
          <span>{plan.daysToFinish} days</span>
          <span>{plan.totalPages} pages</span>
          <span>{streak} day streak</span>
          <span className={`badge ${pct === 100 ? "badge-green" : "badge-blue"}`}>
            {pct === 100 ? "Completed" : `${pct}% done`}
          </span>
        </div>

        <div className="progress-track progress-track--lg">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {/* Day list */}
      <h2 className="section-title">Daily Schedule</h2>
      <div className="day-list">
        {days.map((day) => {
          const wordCount = day.wordCount ?? countWords(day.extractedText);
          return (
            <div
              key={day._id}
              className={`day-card ${day.status === "completed" ? "day-card--done" : ""}`}
            >
              <div className="day-card-left">
                <div className="day-number">Day {day.dayNumber}</div>
                <div className="day-pages">
                  Pages {day.pageStart}-{day.pageEnd} (
                  {day.pageEnd - day.pageStart + 1} pages)
                </div>
                <div className="day-words">
                  ~{wordCount.toLocaleString()} words
                </div>
              </div>

              <div className="day-card-right">
                <Link className="btn btn-outline btn-sm" to={`/days/${day._id}`}>
                  {day.status === "completed" ? "Review" : "Study"}
                </Link>
                {day.status === "completed" ? (
                  <span className="badge badge-green">Done</span>
                ) : (
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => handleDone(day._id)}
                  >
                    Mark Done
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PlanDetail;
