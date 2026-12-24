// ============================================================
// HighlightLayer – wraps readable note content and shows a floating
// glass toolbar (4 pastel highlighter colours + Copy Quote) when the
// user selects text. Works with mouse, touch and Android long-press.
// ============================================================
import { useEffect, useRef, useState } from "react";
import { HL_COLORS, selectionAnchor } from "../lib/highlights";

const TOOLBAR_W = 300;

const HighlightLayer = ({ onCreate, children }) => {
  const layerRef = useRef(null);
  const toolbarRef = useRef(null);
  const [sel, setSel] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      const anchor = selectionAnchor(window.getSelection(), layerRef.current);
      if (anchor) setSel(anchor);
    };
    const onChange = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    const onDown = (e) => {
      if (toolbarRef.current?.contains(e.target)) return;
      setSel(null);
    };
    const onScroll = () => setSel(null);

    document.addEventListener("selectionchange", onChange);
    document.addEventListener("pointerdown", onDown, true);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("selectionchange", onChange);
      document.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!copied) return undefined;
    const id = setTimeout(() => setCopied(false), 1400);
    return () => clearTimeout(id);
  }, [copied]);

  const pick = (colorKey) => {
    onCreate(sel, colorKey);
    setSel(null);
    window.getSelection()?.removeAllRanges();
  };

  const copyQuote = async () => {
    try {
      await navigator.clipboard.writeText(`“${sel.quote}”`);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  let style = null;
  if (sel) {
    const r = sel.rect;
    const vw = window.innerWidth;
    const cx = Math.min(Math.max(r.left + r.width / 2, TOOLBAR_W / 2 + 8), vw - TOOLBAR_W / 2 - 8);
    const above = r.top > 70;
    style = { left: cx, top: above ? r.top - 56 : r.bottom + 10 };
  }

  return (
    <div className="hl-layer" ref={layerRef}>
      {children}
      {sel && style && (
        <div
          ref={toolbarRef}
          className="hl-pop"
          style={style}
          role="toolbar"
          aria-label="Highlight selected text"
          onPointerDown={(e) => e.preventDefault()}
        >
          {HL_COLORS.map((c) => (
            <button
              key={c.key}
              type="button"
              className="hl-swatch"
              style={{ background: c.swatch }}
              aria-label={`Highlight ${c.label}`}
              title={`Highlight ${c.label}`}
              onClick={() => pick(c.key)}
            />
          ))}
          <span className="hl-sep" aria-hidden="true" />
          <button type="button" className="hl-copy" onClick={copyQuote}>
            {copied ? "Copied ✓" : "Copy Quote"}
          </button>
        </div>
      )}
    </div>
  );
};

export default HighlightLayer;
