// ============================================================
// Flashcards – flip cards generated from the local notes engine
// (definitions + MCQ blanks). 3D flip, click/swipe/keyboard
// navigation, and Still Learning / Mastered status saved offline.
// ============================================================
import { useEffect, useMemo, useRef, useState } from "react";

const STATUS_KEY = (id) => `paperzen:flashcards:${id}`;

const loadStatus = (id) => {
  try {
    const obj = JSON.parse(localStorage.getItem(STATUS_KEY(id)) || "{}");
    return obj && typeof obj === "object" ? obj : {};
  } catch {
    return {};
  }
};

const KIND_LABEL = { definition: "Definition", term: "Term", quiz: "Recall" };

const SWIPE_PX = 50;

const Flashcards = ({ cards, storageId }) => {
  const [status, setStatus] = useState(() => loadStatus(storageId));
  const [filter, setFilter] = useState("all"); // all | learning | mastered
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [dir, setDir] = useState(1);
  const drag = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(STATUS_KEY(storageId), JSON.stringify(status));
    } catch {
      // Storage unavailable: statuses last for this session only.
    }
  }, [status, storageId]);

  const list = useMemo(
    () => cards.filter((c) => filter === "all" || status[c.id] === filter),
    [cards, filter, status]
  );

  const safeIndex = Math.min(index, Math.max(0, list.length - 1));
  const card = list[safeIndex];
  const masteredCount = cards.filter((c) => status[c.id] === "mastered").length;
  const learningCount = cards.filter((c) => status[c.id] === "learning").length;
  const percent = cards.length ? Math.round((masteredCount / cards.length) * 100) : 0;

  const go = (step) => {
    if (!list.length) return;
    setDir(step);
    setFlipped(false);
    setIndex((i) => {
      const base = Math.min(i, list.length - 1);
      return (base + step + list.length) % list.length;
    });
  };

  const mark = (value) => {
    if (!card) return;
    setStatus((s) => ({ ...s, [card.id]: value }));
    if (filter === "all") go(1);
    else setFlipped(false);
  };

  const changeFilter = (f) => {
    setFilter(f);
    setIndex(0);
    setFlipped(false);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.target?.tagName === "BUTTON" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        setFlipped((f) => !f);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const onPointerDown = (e) => {
    drag.current = { x: e.clientX, y: e.clientY };
  };

  const onPointerUp = (e) => {
    const start = drag.current;
    drag.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) {
      go(dx < 0 ? 1 : -1);
    } else if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
      setFlipped((f) => !f);
    }
  };

  if (!cards.length) {
    return (
      <div className="notes-panel">
        <p className="muted">No flashcards for this portion yet — they appear once the text has definitions or fill-in questions.</p>
      </div>
    );
  }

  return (
    <div className="fc-wrap">
      <div className="fc-topbar">
        <div className="fc-filters" role="tablist" aria-label="Filter cards">
          {[
            ["all", `All ${cards.length}`],
            ["learning", `🔁 Still learning ${learningCount}`],
            ["mastered", `✅ Mastered ${masteredCount}`],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={filter === key}
              className={`fc-filter ${filter === key ? "fc-filter--active" : ""}`}
              onClick={() => changeFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="fc-percent">{percent}% mastered</span>
      </div>
      <div className="fc-track" aria-hidden="true">
        <div className="fc-track-fill" style={{ width: `${percent}%` }} />
      </div>

      {!card ? (
        <p className="muted fc-empty">Nothing here yet. Mark some cards as you study them.</p>
      ) : (
        <>
          <div className="fc-counter">
            Card {safeIndex + 1} of {list.length}
          </div>

          <div className="fc-scene" key={card.id} data-dir={dir}>
            <div
              className={`fc-card ${flipped ? "fc-card--flipped" : ""}`}
              role="button"
              tabIndex={0}
              aria-label={flipped ? "Show question" : "Show answer"}
              onPointerDown={onPointerDown}
              onPointerUp={onPointerUp}
              onPointerCancel={() => (drag.current = null)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setFlipped((f) => !f);
                }
              }}
            >
              <div className="fc-face fc-face--front">
                <span className={`fc-kind fc-kind--${card.kind}`}>{KIND_LABEL[card.kind] || "Card"}</span>
                <p className="fc-text">{card.front}</p>
                <span className="fc-hint">Tap or swipe · tap to flip</span>
              </div>
              <div className="fc-face fc-face--back">
                <span className="fc-kind fc-kind--back">Answer</span>
                <p className="fc-text">{card.back}</p>
                {card.source && card.source !== card.back && (
                  <p className="fc-source">📄 {card.source}</p>
                )}
              </div>
            </div>
          </div>

          <div className="fc-actions">
            <button type="button" className="fc-nav" onClick={() => go(-1)} aria-label="Previous card">
              ←
            </button>
            <button
              type="button"
              className={`fc-status fc-status--learning ${status[card.id] === "learning" ? "is-on" : ""}`}
              onClick={() => mark("learning")}
            >
              🔁 Still Learning
            </button>
            <button
              type="button"
              className={`fc-status fc-status--mastered ${status[card.id] === "mastered" ? "is-on" : ""}`}
              onClick={() => mark("mastered")}
            >
              ✅ Mastered
            </button>
            <button type="button" className="fc-nav" onClick={() => go(1)} aria-label="Next card">
              →
            </button>
          </div>
          <p className="fc-keys">← → to browse · Space to flip</p>
        </>
      )}
    </div>
  );
};

export default Flashcards;
