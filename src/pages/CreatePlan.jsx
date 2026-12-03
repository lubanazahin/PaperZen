// ============================================================
// CreatePlan – Monochrome Black & White study plan setup page
// ============================================================
import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createPlan } from "../api/api";
import {
  enablePushNotifications,
  getExistingPushSubscription,
  isPushSupported,
} from "../utils/push";
import "./CreatePlan.css";

const INITIAL_SLOTS = [
  { id: "slot-1", label: "08:00 AM", time24: "08:00", active: false },
  { id: "slot-2", label: "09:00 AM", time24: "09:00", active: true },
  { id: "slot-3", label: "06:00 PM", time24: "18:00", active: false },
  { id: "slot-4", label: "08:30 PM", time24: "20:30", active: true },
];

const formatFileSize = (bytes) => {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

const formatTo12Hour = (time24) => {
  const [hStr, mStr] = (time24 || "12:00").split(":");
  const h = Number(hStr);
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 || 12;
  return `${String(hour12).padStart(2, "0")}:${mStr} ${period}`;
};

const getDefaultCustomTime = () => {
  const soon = new Date(Date.now() + 2 * 60 * 1000);
  const hh = String(soon.getHours()).padStart(2, "0");
  const mm = String(soon.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
};

const CreatePlan = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [days, setDays] = useState(7);
  const [slots, setSlots] = useState(INITIAL_SLOTS);
  const [customTime, setCustomTime] = useState(getDefaultCustomTime);
  const [customActive, setCustomActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fileSizeLabel = file ? formatFileSize(file.size) : "";
  const estimatedTotalPages = file
    ? Math.max(1, Math.round(file.size / 24000))
    : 0;

  const pagesPerDay = file
    ? Math.max(1, Math.ceil(estimatedTotalPages / days))
    : 0;
  const sliderPercent = ((days - 1) / (30 - 1)) * 100;

  const isVercelHost =
    typeof window !== "undefined" &&
    window.location.hostname.endsWith(".vercel.app");
  const maxMb = isVercelHost ? 4.2 : 10;

  const handlePickedFile = (picked) => {
    if (!picked) return;
    const isPdf =
      picked.type === "application/pdf" ||
      picked.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setError("Please select a valid PDF file.");
      return;
    }
    if (picked.size > maxMb * 1024 * 1024) {
      setError(
        isVercelHost
          ? "PDF must be 4.2 MB or less on Vercel hosting (4.5 MB server limit)."
          : "PDF file size must be 10 MB or less."
      );
      return;
    }
    setError("");
    setFile(picked);
  };

  const toggleSlot = (id) => {
    setSlots((prev) =>
      prev.map((slot) =>
        slot.id === id ? { ...slot, active: !slot.active } : slot
      )
    );
  };

  const handleGenerate = async () => {
    setError("");
    if (!file) {
      setError("Please upload a PDF file first.");
      return;
    }
    const activeSlots = slots
      .filter((s) => s.active)
      .map((s) => ({ time: s.time24, label: s.label }));

    if (customActive && customTime) {
      if (!activeSlots.some((s) => s.time === customTime)) {
        activeSlots.push({
          time: customTime,
          label: formatTo12Hour(customTime),
        });
      }
    }

    if (activeSlots.length === 0) {
      setError("Please enable at least one daily notification time.");
      return;
    }

    setLoading(true);
    try {
      const title = file.name.replace(/\.pdf$/i, "");
      const startDate = new Date().toLocaleDateString("en-CA");
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const notifyTime = activeSlots[0].time;
      const studyTimes = activeSlots;

      // Best-effort browser push registration so scheduled reminders can be delivered
      if (isPushSupported()) {
        const existing = await getExistingPushSubscription().catch(() => null);
        if (!existing) {
          await enablePushNotifications().catch(() => {});
        }
      }

      const form = new FormData();
      form.append("file", file);
      form.append("title", title);
      form.append("daysToFinish", String(days));
      form.append("startDate", startDate);
      form.append("notifyTime", notifyTime);
      form.append("timezone", timezone);
      form.append("studyTimes", JSON.stringify(studyTimes));
      const res = await createPlan(form);

      navigate(`/plans/${res.plan._id}`);
    } catch (err) {
      setError(err.message || "Could not create study plan.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="pz-cp-canvas">
      <section className="pz-cp-card" aria-label="Create Study Plan">
        <div className="pz-cp-topbar">
          <h1 className="pz-cp-title">Study Plan Setup</h1>
          <button
            type="button"
            className="pz-cp-back"
            onClick={() => navigate("/dashboard")}
          >
            Plans
          </button>
        </div>

        {/* PDF Upload Dropzone */}
        <div
          role="button"
          tabIndex={0}
          className={`pz-cp-file-card ${file ? "pz-cp-file-card--selected" : ""} ${
            dragging ? "pz-cp-file-card--drag" : ""
          }`}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handlePickedFile(e.dataTransfer.files?.[0]);
          }}
          title="Click or drop a PDF file"
        >
          <div className="pz-cp-file-info">
            <span className="pz-cp-file-name">
              {file ? file.name : "Upload PDF"}
            </span>
            <span className="pz-cp-file-meta">
              {file
                ? `${fileSizeLabel} · Ready to generate`
                : `Click or drag & drop a PDF file (max ${isVercelHost ? "4.2 MB" : "10 MB"})`}
            </span>
          </div>

          <span className="pz-cp-file-tag">
            {file ? "Change" : "Browse"}
          </span>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf"
            hidden
            onChange={(e) => handlePickedFile(e.target.files?.[0])}
          />
        </div>

        {/* Dynamic Timeline Section */}
        <div className="pz-cp-section">
          <h2 className="pz-cp-heading">Dynamic Timeline</h2>

          <div className="pz-cp-pill-wrap">
            <span className="pz-cp-pill">
              {file
                ? `~${pagesPerDay} pages/day`
                : `${days} ${days === 1 ? "Day" : "Days"} Plan`}
            </span>
          </div>

          <input
            type="range"
            min={1}
            max={30}
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            aria-label="Days to finish"
            className="pz-cp-slider"
            style={{
              background: `linear-gradient(to right, #FFFFFF 0%, #FFFFFF ${sliderPercent}%, #262626 ${sliderPercent}%, #262626 100%)`,
            }}
          />

          <div className="pz-cp-slider-labels">
            <span className="pz-cp-label-muted">1 Day</span>
            <span className="pz-cp-label-active">
              {days} {days === 1 ? "Day" : "Days"}
            </span>
            <span className="pz-cp-label-muted">30 Days</span>
          </div>
        </div>

        {/* Custom Daily Notification Time Section */}
        <div className="pz-cp-section">
          <h2 className="pz-cp-heading">Custom Daily Notification Time</h2>

          <div className="pz-cp-grid">
            {slots.map((slot) => (
              <button
                key={slot.id}
                type="button"
                role="switch"
                aria-checked={slot.active}
                onClick={() => toggleSlot(slot.id)}
                className={`pz-cp-slot ${
                  slot.active ? "pz-cp-slot--active" : "pz-cp-slot--inactive"
                }`}
              >
                <span className="pz-cp-slot-time">{slot.label}</span>

                <span
                  className={`pz-cp-switch ${
                    slot.active ? "pz-cp-switch--on" : "pz-cp-switch--off"
                  }`}
                  aria-hidden="true"
                >
                  <span className="pz-cp-switch-knob" />
                </span>
              </button>
            ))}
          </div>

          <div
            className={`pz-cp-custom-row ${
              customActive ? "pz-cp-custom-row--active" : "pz-cp-custom-row--inactive"
            }`}
          >
            <div className="pz-cp-custom-left">
              <label htmlFor="pz-cp-custom-time" className="pz-cp-custom-label">
                Custom Time
              </label>
              <input
                id="pz-cp-custom-time"
                type="time"
                value={customTime}
                onChange={(e) => {
                  setCustomTime(e.target.value);
                  if (e.target.value) setCustomActive(true);
                }}
                className="pz-cp-time-input"
              />
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={customActive}
              aria-label="Toggle custom notification time"
              onClick={() => setCustomActive((prev) => !prev)}
              className="pz-cp-custom-switch-btn"
            >
              <span
                className={`pz-cp-switch ${
                  customActive ? "pz-cp-switch--on" : "pz-cp-switch--off"
                }`}
                aria-hidden="true"
              >
                <span className="pz-cp-switch-knob" />
              </span>
            </button>
          </div>
        </div>

        {error && (
          <div className="pz-cp-error" role="alert">
            {error}
          </div>
        )}

        {/* Primary Action */}
        <button
          type="button"
          className="pz-cp-submit"
          onClick={handleGenerate}
          disabled={loading}
        >
          {loading ? "Generating Study Plan..." : "Generate Study Plan"}
        </button>
      </section>
    </main>
  );
};

export default CreatePlan;
