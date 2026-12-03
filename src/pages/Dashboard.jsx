// ============================================================
// Dashboard – lists all study plans + push reminder controls
// ============================================================
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getPlans, deletePlan } from "../api/api";
import {
  isPushSupported,
  getExistingPushSubscription,
  enablePushNotifications,
  disablePushNotifications,
} from "../utils/push";
import { useAndroidInstall } from "../utils/installPrompt";

const Dashboard = () => {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pushSupported] = useState(() => isPushSupported());
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [installHint, setInstallHint] = useState(false);
  const { canInstall, promptInstall, standalone } = useAndroidInstall();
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

    if (pushSupported) {
      getExistingPushSubscription()
        .then((sub) => {
          if (active) setPushEnabled(Boolean(sub));
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [pushSupported]);

  const handleTogglePush = async () => {
    setPushBusy(true);
    try {
      if (pushEnabled) {
        await disablePushNotifications();
        setPushEnabled(false);
      } else {
        await enablePushNotifications();
        setPushEnabled(true);
      }
    } catch (e) {
      alert(e.message);
    } finally {
      setPushBusy(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this plan?")) return;
    try {
      await deletePlan(id);
      setPlans((prev) => prev.filter((p) => p._id !== id));
    } catch (e) {
      alert("Delete failed: " + e.message);
    }
  };

  const handleInstall = async () => {
    if (canInstall) {
      await promptInstall();
      return;
    }
    setInstallHint((prev) => !prev);
  };

  if (loading) return <div className="centered"><div className="spinner" /></div>;

  return (
    <div className="page">
      <div className="page-header">
        <h1>My Study Plans</h1>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          {!standalone && (
            <button className="btn btn-sm btn-outline" onClick={handleInstall}>
              Install App
            </button>
          )}
          {pushSupported && (
            <button
              className={`btn btn-sm ${
                pushEnabled ? "btn-outline" : "btn-ghost"
              }`}
              onClick={handleTogglePush}
              disabled={pushBusy}
            >
              {pushBusy
                ? "Updating..."
                : pushEnabled
                ? "Reminders On"
                : "Enable Reminders"}
            </button>
          )}
          <button className="btn btn-primary" onClick={() => navigate("/create-plan")}>
            New Plan
          </button>
        </div>
      </div>

      {installHint && (
        <p className="error-box" style={{ marginBottom: "16px" }}>
          To install on Android: open this site in Google Chrome, tap the 3-dot menu, and select &quot;Add to Home screen&quot; or &quot;Install app&quot;.
        </p>
      )}

      {error && <p className="error-box">{error}</p>}

      {plans.length === 0 ? (
        <div className="empty-state">
          <h3>No plans yet</h3>
          <p>Upload a PDF to create your first study plan.</p>
          <button className="btn btn-primary" onClick={() => navigate("/create-plan")}>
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
                  <span>{plan.daysToFinish} days</span>
                  <span>{plan.totalPages} pages</span>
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
