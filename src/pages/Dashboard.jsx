// ============================================================
// Dashboard – lists all study plans for the logged-in user
// ============================================================
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getPlans, deletePlan } from "../api/api";

const Dashboard = () => {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    getPlans()
      .then((data) => {
        if (!active) return;
        setPlans(data.plans || []);
        setLoading(false);
      })
      .catch((e) => {
        if (!active) return;
        setError(e.message);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this plan?")) return;
    try {
      await deletePlan(id);
      setPlans((prev) => prev.filter((p) => p._id !== id));
    } catch (e) {
      alert("Delete failed: " + e.message);
    }
  };

  if (loading) return <div className="centered"><div className="spinner" /></div>;

  return (
    <div className="page">
      <div className="page-header">
        <h1>📚 My Study Plans</h1>
        <button className="btn btn-primary" onClick={() => navigate("/upload")}>
          + New Plan
        </button>
      </div>

      {error && <p className="error-box">{error}</p>}

      {plans.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📄</div>
          <h3>No plans yet</h3>
          <p>Upload a PDF to create your first study plan.</p>
          <button className="btn btn-primary" onClick={() => navigate("/upload")}>
            Upload PDF
          </button>
        </div>
      ) : (
        <div className="plan-grid">
          {plans.map((plan) => (
            <div key={plan._id} className="plan-card">
              <div className="plan-card-body">
                <h3 className="plan-title">{plan.title}</h3>
                <div className="plan-meta">
                  <span>📅 {plan.daysToFinish} days</span>
                  <span>📄 {plan.totalPages} pages</span>
                  <span
                    className={`badge ${
                      plan.status === "completed"
                        ? "badge-green"
                        : plan.status === "active"
                        ? "badge-blue"
                        : "badge-gray"
                    }`}
                  >
                    {plan.status}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${plan.progressPercent || 0}%` }}
                  />
                </div>
                <p className="progress-label">
                  {plan.progressPercent || 0}% complete
                </p>
              </div>

              <div className="plan-card-footer">
                <Link className="btn btn-outline" to={`/plans/${plan._id}`}>
                  View Plan
                </Link>
                <button
                  className="btn btn-danger-outline"
                  onClick={() => handleDelete(plan._id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
