// ============================================================
// PlanDetail – overview of one plan + list of daily portions
// ============================================================
import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { getPlan, getDaysForPlan, markDayDone } from "../api/api";

const PlanDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [plan, setPlan] = useState(null);
  const [days, setDays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const [planData, daysData] = await Promise.all([
          getPlan(id),
          getDaysForPlan(id),
        ]);
        setPlan(planData.plan);
        setDays(daysData.days || []);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleDone = async (dayId) => {
    try {
      const res = await markDayDone(dayId);
      // Refresh progress bar & day status
      setDays((prev) =>
        prev.map((d) =>
          d._id === dayId ? { ...d, status: "completed" } : d
        )
      );
      if (plan) {
        setPlan((p) => ({ ...p, progressPercent: res.percent }));
      }
    } catch (e) {
      alert("Could not mark done: " + e.message);
    }
  };

  if (loading) return <div className="centered"><div className="spinner" /></div>;
  if (error)   return <div className="page"><p className="error-box">{error}</p></div>;
  if (!plan)   return null;

  const pct = plan.progressPercent || 0;

  return (
    <div className="page">
      <button className="btn btn-ghost back-btn" onClick={() => navigate("/dashboard")}>
        ← Back
      </button>

      {/* Plan header */}
      <div className="plan-header-card">
        <h1>{plan.title}</h1>
        <div className="plan-meta">
          <span>📅 {plan.daysToFinish} days</span>
          <span>📄 {plan.totalPages} pages</span>
          <span className={`badge ${pct === 100 ? "badge-green" : "badge-blue"}`}>
            {pct === 100 ? "Completed 🎉" : `${pct}% done`}
          </span>
        </div>

        {/* Big progress bar */}
        <div className="progress-track progress-track--lg">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {/* Day list */}
      <h2 className="section-title">Daily Schedule</h2>
      <div className="day-list">
        {days.map((day) => (
          <div
            key={day._id}
            className={`day-card ${day.status === "completed" ? "day-card--done" : ""}`}
          >
            <div className="day-card-left">
              <div className="day-number">Day {day.dayNumber}</div>
              <div className="day-pages">
                Pages {day.pageStart}–{day.pageEnd} ({day.pageEnd - day.pageStart + 1} pages)
              </div>
              <div className="day-words">
                ~{day.wordCount?.toLocaleString()} words
              </div>
            </div>

            <div className="day-card-right">
              {day.status === "completed" ? (
                <span className="badge badge-green">✅ Done</span>
              ) : (
                <>
                  <Link className="btn btn-outline btn-sm" to={`/days/${day._id}`}>
                    Study
                  </Link>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => handleDone(day._id)}
                  >
                    Mark Done
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PlanDetail;
