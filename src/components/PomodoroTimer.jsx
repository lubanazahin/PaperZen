// ============================================================
// PomodoroTimer – compact, collapsible 25-minute focus timer.
// Runs on an end timestamp so it stays accurate in background tabs.
// Session counts are stored locally, so it works offline.
// ============================================================
import { useEffect, useState } from "react";

const FOCUS_SECONDS = 25 * 60;

const today = () => new Date().toISOString().slice(0, 10);
const SESSIONS_KEY = () => `paperzen:pomodoro:${today()}`;

const loadSessions = () => {
  try {
    return Number(localStorage.getItem(SESSIONS_KEY())) || 0;
  } catch {
    return 0;
  }
};

const saveSessions = (n) => {
  try {
    localStorage.setItem(SESSIONS_KEY(), String(n));
  } catch {
    // Storage unavailable: the count resets on reload.
  }
};

const fmt = (sec) =>
  `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;

const notifyDone = () => {
  navigator.vibrate?.([200, 100, 200]);
  if (typeof Notification !== "undefined" && Notification.permission === "granted") {
    new Notification("Focus session complete 🎉", { body: "Take a 5-minute break." });
  }
};

const PomodoroTimer = () => {
  const [open, setOpen] = useState(false);
  const [endAt, setEndAt] = useState(null);
  const [pausedLeft, setPausedLeft] = useState(FOCUS_SECONDS);
  const [now, setNow] = useState(() => Date.now());
  const [sessions, setSessions] = useState(loadSessions);

  const running = endAt !== null;
  const left = running ? Math.max(0, Math.ceil((endAt - now) / 1000)) : pausedLeft;
  const progress = 1 - left / FOCUS_SECONDS;

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (endAt === null || left > 0) return;
    setEndAt(null);
    setPausedLeft(FOCUS_SECONDS);
    setSessions((prev) => {
      const next = prev + 1;
      saveSessions(next);
      return next;
    });
    notifyDone();
  }, [endAt, left]);

  const start = () => {
    setNow(Date.now());
    setEndAt(Date.now() + pausedLeft * 1000);
  };

  const pause = () => {
    setPausedLeft(left);
    setEndAt(null);
  };

  const reset = () => {
    setEndAt(null);
    setPausedLeft(FOCUS_SECONDS);
  };

  return (
    <div className={`pomo ${open ? "pomo--open" : ""} ${running ? "pomo--running" : ""}`}>
      {open ? (
        <div className="pomo-card" role="region" aria-label="Focus timer">
          <div className="pomo-head">
            <span className="pomo-title">🍅 Focus timer</span>
            <button
              type="button"
              className="pomo-toggle"
              onClick={() => setOpen(false)}
              aria-label="Collapse timer"
            >
              ▾
            </button>
          </div>
          <div className="pomo-time">{fmt(left)}</div>
          <div className="pomo-track" aria-hidden="true">
            <div className="pomo-fill" style={{ transform: `scaleX(${progress})` }} />
          </div>
          <div className="pomo-actions">
            {running ? (
              <button type="button" className="btn btn-primary btn-sm" onClick={pause}>
                ⏸ Pause
              </button>
            ) : (
              <button type="button" className="btn btn-primary btn-sm" onClick={start}>
                ▶ {pausedLeft < FOCUS_SECONDS ? "Resume" : "Start 25 min"}
              </button>
            )}
            <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>
              ↺ Reset
            </button>
          </div>
          <div className="pomo-stats">
            {sessions} session{sessions === 1 ? "" : "s"} today · {sessions * 25} min focused
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="pomo-pill"
          onClick={() => setOpen(true)}
          aria-label={`Open focus timer, ${fmt(left)} left`}
        >
          <span className="pomo-pill-dot" />
          🍅 {fmt(left)}
        </button>
      )}
    </div>
  );
};

export default PomodoroTimer;
