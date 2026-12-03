// ============================================================
// UploadPlan – PDF upload + plan creation form
// ============================================================
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createPlan } from "../api/api";

const UploadPlan = () => {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState("");
  const [days, setDays] = useState(7);
  const [notifyTime, setNotifyTime] = useState("08:00");
  const [timezone, setTimezone] = useState(
    Intl.DateTimeFormat().resolvedOptions().timeZone
  );
  const [lowTimeMode, setLowTimeMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) { setError("Please choose a PDF file."); return; }

    setLoading(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("title", title || file.name.replace(".pdf", ""));
      form.append("daysToFinish", days);
      form.append("notifyTime", notifyTime);
      form.append("timezone", timezone);
      form.append("lowTimeMode", String(lowTimeMode));
      form.append("startDate", new Date().toLocaleDateString("en-CA")); // local YYYY-MM-DD

      const data = await createPlan(form);
      navigate(`/plans/${data.plan._id}`);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page page-narrow">
      <h1>📤 Upload a PDF</h1>
      <p className="subtitle">PaperZen will split the pages into a smart daily study plan.</p>

      {error && <p className="error-box">{error}</p>}

      <form className="form-card" onSubmit={handleSubmit}>
        {/* File picker */}
        <div
          className={`drop-zone ${file ? "drop-zone--active" : ""}`}
          onClick={() => document.getElementById("pdf-input").click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files[0];
            if (f?.type === "application/pdf") setFile(f);
          }}
        >
          {file ? (
            <>
              <span className="drop-icon">✅</span>
              <p>{file.name}</p>
              <small>{(file.size / 1024 / 1024).toFixed(2)} MB</small>
            </>
          ) : (
            <>
              <span className="drop-icon">📄</span>
              <p>Click or drag a PDF here</p>
              <small>Max 10 MB</small>
            </>
          )}
          <input
            id="pdf-input"
            type="file"
            accept="application/pdf"
            hidden
            onChange={(e) => setFile(e.target.files[0] || null)}
          />
        </div>

        {/* Title */}
        <label className="form-label">Plan title (optional)</label>
        <input
          className="form-input"
          type="text"
          placeholder="e.g. Chapter 3 – Biology"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        {/* Days */}
        <label className="form-label">Days to finish</label>
        <input
          className="form-input"
          type="number"
          min={1}
          max={365}
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
        />

        {/* Notify time */}
        <label className="form-label">Daily reminder time</label>
        <input
          className="form-input"
          type="time"
          value={notifyTime}
          onChange={(e) => setNotifyTime(e.target.value)}
        />

        {/* Timezone */}
        <label className="form-label">Timezone</label>
        <input
          className="form-input"
          type="text"
          value={timezone}
          onChange={(e) => setTimezone(e.target.value)}
        />

        {/* Low-time mode */}
        <label
          className="form-label"
          style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}
        >
          <input
            type="checkbox"
            checked={lowTimeMode}
            onChange={(e) => setLowTimeMode(e.target.checked)}
          />
          Short reminder mode (compact notifications)
        </label>

        <button className="btn btn-primary btn-full" type="submit" disabled={loading}>
          {loading ? "Creating plan…" : "Create Study Plan"}
        </button>
      </form>
    </div>
  );
};

export default UploadPlan;
