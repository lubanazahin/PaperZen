// ============================================================
// Highlight helpers – persistence (localStorage, works offline),
// DOM text anchoring and token splitting. Pure JS, no network.
// ============================================================

export const HL_COLORS = [
  { key: "yellow", label: "Yellow", swatch: "#fde68a" },
  { key: "mint", label: "Mint", swatch: "#a7f3d0" },
  { key: "sky", label: "Sky", swatch: "#bae6fd" },
  { key: "rose", label: "Rose", swatch: "#fbcfe8" },
];

const storageKey = (id) => `paperzen:highlights:${id}`;

export const loadHighlights = (id) => {
  try {
    const list = JSON.parse(localStorage.getItem(storageKey(id)) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

export const saveHighlights = (id, list) => {
  try {
    localStorage.setItem(storageKey(id), JSON.stringify(list));
  } catch {
    // Storage full or disabled: highlights stay in memory for this session.
  }
};

export const groupByBlock = (list) => {
  const map = new Map();
  list.forEach((h) => {
    if (!map.has(h.blockId)) map.set(h.blockId, []);
    map.get(h.blockId).push(h);
  });
  return map;
};

// Splits engine tokens at highlight boundaries so each piece carries
// its colour. Offsets are relative to the sentence text.
export const splitTokensByHighlights = (tokens, highlights) => {
  const out = [];
  let offset = 0;
  tokens.forEach((tk) => {
    const tStart = offset;
    const tEnd = offset + tk.text.length;
    offset = tEnd;
    const cuts = new Set([tStart, tEnd]);
    highlights.forEach((h) => {
      if (h.start > tStart && h.start < tEnd) cuts.add(h.start);
      if (h.end > tStart && h.end < tEnd) cuts.add(h.end);
    });
    const points = [...cuts].sort((a, b) => a - b);
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const hl = highlights.find((h) => h.start <= a && h.end >= b);
      out.push({
        text: tk.text.slice(a - tStart, b - tStart),
        type: tk.type,
        tokStart: tStart,
        color: hl?.color || null,
      });
    }
  });
  return out;
};

const closestBlock = (node, container) => {
  const el = node?.nodeType === 1 ? node : node?.parentElement;
  const block = el?.closest?.("[data-block-id]");
  return block && container.contains(block) ? block : null;
};

// Converts the current DOM selection into a sentence-relative anchor.
export const selectionAnchor = (selection, container) => {
  if (!selection || selection.isCollapsed || selection.rangeCount === 0 || !container) return null;
  const range = selection.getRangeAt(0);
  const blockEl = closestBlock(range.startContainer, container);
  if (!blockEl) return null;

  const pre = document.createRange();
  pre.selectNodeContents(blockEl);
  pre.setEnd(range.startContainer, range.startOffset);
  let start = pre.toString().length;

  let end = blockEl.textContent.length;
  if (closestBlock(range.endContainer, container) === blockEl) {
    const post = document.createRange();
    post.selectNodeContents(blockEl);
    post.setEnd(range.endContainer, range.endOffset);
    end = post.toString().length;
  }

  const raw = blockEl.textContent.slice(start, end);
  const quote = raw.trim();
  if (!quote) return null;
  start += raw.length - raw.trimStart().length;
  end -= raw.length - raw.trimEnd().length;

  const rect = range.getBoundingClientRect();
  return {
    blockId: blockEl.dataset.blockId,
    start,
    end,
    quote,
    rect: { left: rect.left, top: rect.top, bottom: rect.bottom, width: rect.width },
  };
};

export const createHighlight = (anchor, color) => ({
  id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
  blockId: anchor.blockId,
  start: anchor.start,
  end: anchor.end,
  quote: anchor.quote,
  color,
  createdAt: new Date().toISOString(),
});
