// ============================================================
// NotesViewer – progressive, interactive bento-style study notes
// (pure client-side). Sections reveal on scroll, tokens open pop-up
// notes, Recall Mode blurs key items, and text can be highlighted
// (persisted to localStorage so it survives offline reloads).
// ============================================================
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ListenBar from "./ListenBar";
import HighlightLayer from "./HighlightLayer";
import {
  HL_COLORS,
  createHighlight,
  groupByBlock,
  loadHighlights,
  saveHighlights,
  splitTokensByHighlights,
} from "../lib/highlights";

const TOKEN_CLASS = {
  formula: "nv-tok nv-tok--formula",
  date: "nv-tok nv-tok--date",
  number: "nv-tok nv-tok--number",
  proper: "nv-tok nv-tok--proper",
  term: "nv-tok nv-tok--term",
};

const TYPE_LABEL = {
  proper: "Proper noun",
  term: "Technical term",
  date: "Date",
  number: "Number",
  formula: "Formula",
};

const termClass = (type) =>
  type === "proper" || type === "acronym" || type === "code"
    ? "nv-term nv-term--proper"
    : "nv-term nv-term--term";

const buildSpeechText = (notes) => {
  const parts = [notes.title ? `Notes on ${notes.title}.` : ""];
  if (notes.takeaways?.length) {
    parts.push("Key takeaways.");
    notes.takeaways.forEach((t) => parts.push(t.text));
  }
  if (notes.definitions?.length) {
    parts.push("Definitions.");
    notes.definitions.forEach((d) => parts.push(`${d.term}. ${d.meaning || d.text}`));
  }
  return parts.filter(Boolean).join(" ");
};

// Fades a block in the first time it scrolls into view.
const Reveal = ({ children, className = "", delay = 0, onFirstView }) => {
  const ref = useRef(null);
  const cbRef = useRef(onFirstView);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    cbRef.current = onFirstView;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSeen(true);
        cbRef.current?.();
        io.disconnect();
      },
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`nv-reveal ${seen ? "nv-reveal--in" : ""} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
};

const NotePopup = ({ pop, onClose }) => {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className={`nv-pop nv-pop--${pop.kind}`} role="dialog" aria-label={pop.title}>
      <div className="nv-pop-head">
        <span className="nv-pop-kind">{pop.label}</span>
        <button type="button" className="nv-pop-close" onClick={onClose} aria-label="Close note">
          ✕
        </button>
      </div>
      <h4 className="nv-pop-title">{pop.title}</h4>
      {pop.body && <p className="nv-pop-body">{pop.body}</p>}
      {pop.related?.length > 0 && (
        <>
          <div className="nv-pop-sub">Also appears in</div>
          <ul className="nv-pop-list">
            {pop.related.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
};

const NotesViewer = ({ notes, storageId }) => {
  const rootRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const [pop, setPop] = useState(null);
  const [toast, setToast] = useState(null);
  const [highlights, setHighlights] = useState(() => loadHighlights(storageId));
  const [recall, setRecall] = useState(false);
  const [revealed, setRevealed] = useState(() => new Set());

  useEffect(() => {
    const onScroll = () => {
      const el = rootRef.current;
      if (!el) return;
      const total = el.offsetHeight - window.innerHeight;
      const scrolled = -el.getBoundingClientRect().top;
      setProgress(total <= 0 ? 100 : Math.min(100, Math.max(0, (scrolled / total) * 100)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [notes]);

  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    saveHighlights(storageId, highlights);
  }, [highlights, storageId]);

  const speechText = useMemo(() => buildSpeechText(notes), [notes]);
  const blockById = useMemo(() => new Map(notes.blocks.map((b) => [b.id, b])), [notes]);
  const hlByBlock = useMemo(() => groupByBlock(highlights), [highlights]);

  const paragraphs = useMemo(() => {
    const groups = [];
    notes.blocks.forEach((b) => {
      const last = groups[groups.length - 1];
      if (last && last.para === b.para) last.items.push(b);
      else groups.push({ para: b.para, items: [b] });
    });
    return groups;
  }, [notes]);

  const relatedFor = useCallback(
    (term, exclude = "") => {
      const needle = term.toLowerCase();
      return notes.blocks
        .filter((b) => b.text !== exclude && b.text.toLowerCase().includes(needle))
        .slice(0, 3)
        .map((b) => b.text);
    },
    [notes]
  );

  const closePop = useCallback(() => setPop(null), []);

  const openTokenPop = useCallback(
    (tk, sentence) =>
      setPop({
        kind: tk.type,
        label: TYPE_LABEL[tk.type] || "Note",
        title: tk.text,
        body: sentence,
        related: relatedFor(tk.text, sentence),
      }),
    [relatedFor]
  );

  const definitionPop = useCallback(
    (d) => ({
      kind: "definition",
      label: "Definition",
      title: d.term,
      body: d.meaning || d.text,
      related: relatedFor(d.term, d.text),
    }),
    [relatedFor]
  );

  const addHighlight = useCallback((anchor, color) => {
    setHighlights((list) => [...list, createHighlight(anchor, color)]);
  }, []);

  const removeHighlight = (id) => setHighlights((list) => list.filter((h) => h.id !== id));

  // Recall mode: hidden items blur; a tap reveals them, a second tap opens the note.
  const isHidden = (key) => recall && !revealed.has(key);
  const toggleReveal = (key) =>
    setRevealed((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  const activate = (key, fn) => (isHidden(key) ? toggleReveal(key) : fn());

  const renderBlock = (b) =>
    splitTokensByHighlights(b.tokens, hlByBlock.get(b.id) || []).map((p, i) => {
      let node;
      if (p.type === "plain") {
        node = <span key={i}>{p.text}</span>;
      } else {
        const key = `tok:${b.id}:${p.tokStart}`;
        const hidden = isHidden(key);
        node = (
          <button
            key={i}
            type="button"
            className={`${TOKEN_CLASS[p.type] || "nv-tok"}${hidden ? " nv-blur" : ""}`}
            onClick={() =>
              activate(key, () => openTokenPop({ type: p.type, text: p.text }, b.text))
            }
            aria-label={`${TYPE_LABEL[p.type] || "Note"}: ${p.text}`}
          >
            {p.text}
          </button>
        );
      }
      return p.color ? (
        <mark key={i} className={`nv-hl nv-hl--${p.color}`}>
          {node}
        </mark>
      ) : (
        node
      );
    });

  const readMinutes = notes.meta?.readMinutes || 1;
  const takeaways = notes.takeaways || [];
  const definitions = notes.definitions || [];
  const facts = notes.facts || [];
  const terms = notes.terms || [];
  const questions = notes.questions || [];

  return (
    <div className="notes-viewer" ref={rootRef}>
      <div className="nv-progress" aria-hidden="true">
        <div className="nv-progress-fill" style={{ width: `${progress}%` }} />
      </div>

      {toast && (
        <button
          type="button"
          className="nv-toast"
          onClick={() => {
            setPop(toast.pop);
            setToast(null);
          }}
        >
          <span className="nv-toast-kind">{toast.label}</span>
          <span className="nv-toast-title">{toast.title}</span>
          <span className="nv-toast-hint">Tap to open</span>
          <span
            className="nv-toast-close"
            role="button"
            tabIndex={0}
            aria-label="Dismiss"
            onClick={(e) => {
              e.stopPropagation();
              setToast(null);
            }}
          >
            ✕
          </span>
        </button>
      )}

      {pop && <NotePopup pop={pop} onClose={closePop} />}

      <header className="nv-hero">
        <div className="nv-hero-top">
          <span className="nv-chip nv-chip--read">⏱ {readMinutes} min read</span>
          <span className="nv-chip">{notes.meta?.wordCount?.toLocaleString() || 0} words</span>
          <span className="nv-chip">{notes.meta?.sentenceCount || 0} sentences</span>
        </div>
        <h2 className="nv-title">{notes.title || "Study Notes"}</h2>
        {notes.summary && <p className="nv-summary">{notes.summary}</p>}
      </header>

      <div className="nv-controls">
        <label className="nv-switch">
          <input
            type="checkbox"
            role="switch"
            checked={recall}
            onChange={(e) => {
              setRecall(e.target.checked);
              setRevealed(new Set());
            }}
          />
          <span className="nv-switch-track" aria-hidden="true">
            <span className="nv-switch-thumb" />
          </span>
          <span className="nv-switch-label">
            🧠 Recall Mode
            <small>{recall ? "Tap a blurred item to test yourself" : "Blur key terms to test memory"}</small>
          </span>
        </label>
      </div>

      <div className="nv-listen">
        <ListenBar text={speechText} />
      </div>

      <HighlightLayer onCreate={addHighlight}>
        <div className="nv-bento">
          {takeaways.length > 0 && (
            <Reveal className="nv-span-2">
              <section className="nv-card nv-card--tldr">
                <h3 className="nv-card-title">⚡ TL;DR · Key Takeaways</h3>
                <ol className="nv-takeaways">
                  {takeaways.map((t, i) => {
                    const block = blockById.get(t.sentenceId);
                    return (
                      <li key={t.sentenceId}>
                        <span className="nv-num">{i + 1}</span>
                        <span className="nv-sentence" data-block-id={t.sentenceId}>
                          {block ? renderBlock(block) : t.text}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </section>
            </Reveal>
          )}

          {definitions.length > 0 && (
            <Reveal
              className="nv-reveal-card"
              onFirstView={() =>
                setToast((prev) =>
                  prev ?? {
                    label: "📘 Definition",
                    title: definitions[0].term,
                    pop: definitionPop(definitions[0]),
                  }
                )
              }
            >
              <section className="nv-card nv-card--def">
                <h3 className="nv-card-title">📘 Key Definitions</h3>
                <ul className="nv-list">
                  {definitions.map((d) => {
                    const key = `def:${d.sentenceId}`;
                    return (
                      <li key={key}>
                        <button
                          type="button"
                          className="nv-term nv-term--def nv-term-btn"
                          onClick={() => activate(key, () => setPop(definitionPop(d)))}
                        >
                          {d.term}
                        </button>
                        <button
                          type="button"
                          className={`nv-def-text nv-def-btn${isHidden(key) ? " nv-blur" : ""}`}
                          onClick={() => activate(key, () => setPop(definitionPop(d)))}
                        >
                          {d.meaning || d.text}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            </Reveal>
          )}

          {facts.length > 0 && (
            <Reveal className="nv-reveal-card" delay={80}>
              <section className="nv-card nv-card--fact">
                <h3 className="nv-card-title">🗓 Dates, Numbers &amp; Formulas</h3>
                <ul className="nv-list">
                  {facts.slice(0, 8).map((f) => (
                    <li key={f.sentenceId}>
                      <div className="nv-fact-chips">
                        {f.tokens.slice(0, 4).map((tk, i) => {
                          const key = `fact:${f.sentenceId}:${i}`;
                          return (
                            <button
                              key={i}
                              type="button"
                              className={`${TOKEN_CLASS[tk.type] || "nv-tok"}${isHidden(key) ? " nv-blur" : ""}`}
                              onClick={() => activate(key, () => openTokenPop(tk, f.text))}
                            >
                              {tk.text}
                            </button>
                          );
                        })}
                      </div>
                      <span className="nv-fact-text">{f.text}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </Reveal>
          )}

          {terms.length > 0 && (
            <Reveal className="nv-span-2" delay={120}>
              <section className="nv-card nv-card--terms">
                <h3 className="nv-card-title">🏷 Important Terms</h3>
                <div className="nv-term-cloud">
                  {terms.slice(0, 20).map((t) => {
                    const key = `term:${t.term}`;
                    return (
                      <button
                        key={t.term}
                        type="button"
                        className={`${termClass(t.type)} nv-term-btn${isHidden(key) ? " nv-blur" : ""}`}
                        title={`${t.count} mentions`}
                        onClick={() =>
                          activate(key, () =>
                            setPop({
                              kind: t.type === "acronym" || t.type === "code" ? "proper" : t.type,
                              label: TYPE_LABEL[t.type] || "Technical term",
                              title: t.term,
                              body: `Mentioned ${t.count} times in this section.`,
                              related: relatedFor(t.term),
                            })
                          )
                        }
                      >
                        {t.term}
                        <small>×{t.count}</small>
                      </button>
                    );
                  })}
                </div>
              </section>
            </Reveal>
          )}
        </div>

        <section className="nv-fulltext">
          <h3 className="nv-section-title">📝 Annotated Notes</h3>
          <div className="nv-legend">
            <span className="nv-tok nv-tok--proper">Proper noun</span>
            <span className="nv-tok nv-tok--term">Technical term</span>
            <span className="nv-tok nv-tok--date">Date</span>
            <span className="nv-tok nv-tok--number">Number</span>
            <span className="nv-tok nv-tok--formula">Formula</span>
            <span className="nv-legend-hint">Select text to highlight · tap a token for a pop-up</span>
          </div>
          {paragraphs.map((g, i) => (
            <Reveal key={g.para} delay={Math.min(i * 40, 240)}>
              <p className="nv-para">
                {g.items.map((b) => (
                  <span
                    key={b.id}
                    data-block-id={b.id}
                    className={`nv-sentence nv-sentence--${b.category}`}
                  >
                    {renderBlock(b)}{" "}
                  </span>
                ))}
              </p>
            </Reveal>
          ))}

          {highlights.length > 0 && (
            <div className="hl-list">
              <div className="hl-list-head">
                <span>🖍 Your highlights ({highlights.length})</span>
                <button type="button" className="hl-clear" onClick={() => setHighlights([])}>
                  Clear all
                </button>
              </div>
              <ul>
                {highlights.map((h) => (
                  <li key={h.id}>
                    <span
                      className={`hl-dot`}
                      style={{ background: HL_COLORS.find((c) => c.key === h.color)?.swatch }}
                    />
                    <span className="hl-quote">“{h.quote}”</span>
                    <button
                      type="button"
                      className="hl-remove"
                      onClick={() => removeHighlight(h.id)}
                      aria-label="Remove highlight"
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </HighlightLayer>

      {questions.length > 0 && (
        <Reveal>
          <section className="nv-card nv-card--q">
            <h3 className="nv-card-title">💡 Review Questions</h3>
            <ol className="nv-list nv-list--ol">
              {questions.map((q, i) => (
                <li key={i}>{q}</li>
              ))}
            </ol>
          </section>
        </Reveal>
      )}
    </div>
  );
};

export default NotesViewer;
