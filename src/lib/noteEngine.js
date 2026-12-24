// ============================================================
// PaperZen Local Note Engine
// 100% pure JavaScript — no LLM, no network, no dependencies.
// Shared by the React client (Vite) and the Node backend.
// Turns raw PDF text into a structured, colour-tagged study kit:
// takeaways, definitions, formulas/dates, terms, MCQs,
// true/false questions, flashcards and a concept graph.
// ============================================================

// ── Vocabulary ───────────────────────────────────────────────
const STOPWORDS = new Set(
  `a about above after again against all am an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has have having he her here hers herself him himself his how i if in into is it its itself just me more most my myself no nor not now of off on once only or other our ours ourselves out over own same she should so some such than that the their theirs them themselves then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your yours yourself yourself also however therefore thus hence within without may might must shall cannot one two three first second yet still much many often rather quite upon used using use uses across around among toward towards towards given gives give called call called due both either neither per vs etc eg ie ie fig figure chapter page section table equation`.split(
    /\s+/
  )
);

// Signal words that mark a sentence as a conclusion / core idea.
const SIGNAL_WORDS = [
  "important", "crucial", "key", "main", "core", "critical", "essential",
  "therefore", "conclude", "conclusion", "result", "results", "shows",
  "showed", "demonstrates", "indicates", "suggests", "overall", "total",
  "summary", "principle", "law", "theory", "hypothesis", "effect",
  "benefit", "risk", "cause", "leads to", "results in", "depends on",
  "must", "should", "only", "never", "always", "most", "less", "more",
];

const MONTHS =
  "January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept|Sep|Oct|Nov|Dec";

// ── Regexes ──────────────────────────────────────────────────
const DEFINITION_PATTERNS = [
  /\b(?:is|are|was|were|has been|have been)\s+(?:defined|described|termed|called|known|considered|regarded)\s+(?:as|to be)\b/i,
  /\bdefined as\b/i,
  /\bdefined by\b/i,
  /\bmeans\b/i,
  /\b(?:refer|refers|referred)\s+to\b/i,
  /\bknown as\b/i,
  /\bbe referred to as\b/i,
  /\bconsists of\b/i,
  /\bcharacterized by\b/i,
  /\bcan be (?:defined|described|thought of|viewed)\b/i,
  /\bthe term\s+["“']?[\w-]+["”']?\s+(?:is|means|refers)/i,
  /\bwe (?:define|call|term)\b/i,
  /\brefers to\b/i,
];

// `"Term" — definition` / `Term: definition` style lines.
const COLON_DEFINITION = /^\s*["“']?([A-Z][\wÀ-ÿ'’-]+(?:\s+[A-Z][\wÀ-ÿ'’-]+){0,3})["”']?\s*[:—–-]\s+\S.{8,}$/;

const YEAR_RE = /\b(?:1[0-9]{3}|20[0-9]{2}|3000)\b/g;
const DATE_RE = new RegExp(
  `\\b(?:${MONTHS})\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{4})?\\b|\\b\\d{1,2}\\s+(?:${MONTHS})\\.?(?:,?\\s+\\d{4})?\\b|\\b\\d{1,2}[/.-]\\d{1,2}[/.-]\\d{2,4}\\b`,
  "gi"
);
const NUMBER_RE =
  /[-+−]?\d[\d,]*(?:\.\d+)?(?:\s?(?:%|percent|ppm|kPa|MPa|GPa|°C|°F|km|cm|mm|nm|kg|mg|ms|Hz|kHz|MHz|GB|MB|TB|mol|mmol|µm|um)){0,1}/g;
const FORMULA_RES = [
  /\b[A-Za-zα-ω][A-Za-z0-9_()]{0,8}\s*[=≈≤≥]\s*[-+−*/^0-9A-Za-zα-ω_{}().]{2,34}/g,
  /\b\d[\d,.]*\s*(?:[×÷+\-−*/]\s*\d[\d,.]*)+\s*[=≈]\s*[\d,.]+/g,
];
const GREEK_RE = /[αβγδεζηθικλμνξπρστυφχψωΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ]/g;
const ACRONYM_RE = /\b[A-Z][A-Z0-9]{1,7}\b/g;
const CAMEL_RE = /\b[A-Za-z]+[A-Z][A-Za-z0-9]*\b/g;
const PROPER_RE =
  /\b[A-ZÀ-Þ][\wÀ-ÿ'’-]+(?:\s+[A-ZÀ-Þ][\wÀ-ÿ'’-]+){0,3}\b/g;

// ── Small helpers ────────────────────────────────────────────
const clean = (s) =>
  String(s || "")
    .replace(/\s+/g, " ")
    .trim();

const uniqBy = (arr, key) => {
  const seen = new Set();
  const out = [];
  for (const item of arr) {
    const k = key(item);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push(item);
  }
  return out;
};

const shuffle = (arr, seed = 7) => {
  const a = [...arr];
  let s = seed >>> 0 || 1;
  for (let i = a.length - 1; i > 0; i--) {
    // deterministic LCG so backend + client produce identical quizzes
    s = (s * 1664525 + 1013904223) % 4294967296;
    const j = Math.floor((s / 4294967296) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const words = (s) => String(s || "").match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || [];

const lowerSet = (list) => new Set(list.map((w) => w.toLowerCase()));

const looksLikeHeading = (line, maxIdx) => {
  if (maxIdx < 3) return false; // first lines are usually metadata
  const t = line.trim();
  if (t.length < 3 || t.length > 72) return false;
  if (/[.!?]$/.test(t)) return false;
  if (/^\d+(?:\.\d+)*\s+\S/.test(t)) return true; // "3.2 Neural Plasticity"
  if (/^Chapter\s+\d+/i.test(t)) return true;
  const ws = words(t);
  if (ws.length > 10 || ws.length < 2) return false;
  const caps = ws.filter((w) => /^[A-ZÀ-Þ]/.test(w)).length;
  return caps / ws.length >= 0.7;
};

// ── Sentence segmentation ────────────────────────────────────
export const splitSentences = (text) => {
  const paragraphs = String(text || "")
    .replace(/\r/g, "")
    .split(/\n{2,}|(?=\n\s*\n)/)
    .map((p) => clean(p))
    .filter(Boolean);

  const out = [];
  paragraphs.forEach((para, pi) => {
    // Split on sentence enders, keeping abbreviations glued together.
    const parts = para
      .replace(
        /(^|\s)([A-Z]\.)\s+/g,
        "$1$2\u0000"
      )
      .replace(/\b(?:e\.g|i\.e|vs|etc|no|fig|approx|Dr|Mr|Mrs|Ms|Prof|St)\.\s+/gi, (m) => m.replace(" ", "\u0000"))
      .split(/(?<=[.!?])\s+(?=[A-Z“"''\d]|$)/)
      .map((s) => clean(s.replace(/\u0000/g, " ")))
      .filter((s) => s.length > 2);

    parts.forEach((sentence, si) => {
      if (sentence.length < 20 && parts[si + 1]) {
        parts[si + 1] = `${sentence} ${parts[si + 1]}`; // glue fragments
        parts[si] = "";
      }
    });

    parts.filter(Boolean).forEach((sentence) => {
      out.push({
        id: `s${out.length}`,
        text: sentence,
        para: pi,
        words: words(sentence).length,
      });
    });
  });
  return out;
};

// ── Fact / numeric detection ─────────────────────────────────
const collectNumbers = (sentence) => {
  const found = [];
  const years = sentence.match(YEAR_RE) || [];
  years.forEach((y) => found.push({ text: y, type: "date" }));

  DATE_RE.lastIndex = 0;
  let m;
  while ((m = DATE_RE.exec(sentence))) {
    found.push({ text: clean(m[0]), type: "date" });
  }

  NUMBER_RE.lastIndex = 0;
  while ((m = NUMBER_RE.exec(sentence))) {
    const t = clean(m[0]);
    if (!t || t.length > 16) continue;
    if (found.some((f) => f.text === t)) continue;
    if (YEAR_RE.test(t) && years.includes(t)) continue;
    found.push({ text: t, type: "number" });
  }
  return uniqBy(found, (f) => `${f.type}:${f.text}`);
};

const findFormulas = (sentence) => {
  const out = [];
  FORMULA_RES.forEach((re) => {
    let m;
    re.lastIndex = 0;
    while ((m = re.exec(sentence))) {
      const text = clean(m[0]).replace(/[.,;:]+$/, "");
      if (text.length < 3 || text.length > 46) continue;
      if (/^(?:the|this|these|that|those|where|shown|shows)\b/i.test(text)) continue;
      if (!/[=≈≤≥×÷^]/.test(text) && !/[+\-*/]/.test(text)) continue;
      out.push({ text, type: "formula" });
      if (re.lastIndex === m.index) re.lastIndex += 1;
    }
  });
  return uniqBy(out, (f) => f.text);
};

const testRe = (re, s) => {
  re.lastIndex = 0;
  const hit = re.test(s);
  re.lastIndex = 0;
  return hit;
};

const isFactSentence = (sentence) =>
  testRe(NUMBER_RE, sentence) ||
  testRe(YEAR_RE, sentence) ||
  testRe(DATE_RE, sentence) ||
  findFormulas(sentence).length > 0;

// ── Definitions ──────────────────────────────────────────────
const trimTerm = (raw) => {
  let t = clean(raw)
    .replace(/\([^)]*\)/g, " ")           // drop parenthetical asides
    .replace(/[()."”'’,;:]+$/g, "")
    .trim();
  // keep the head noun phrase of appositives: "hippocampus, a structure" -> "hippocampus"
  const parts = t.split(/\s*,\s*/);
  if (parts.length > 1) t = parts[0];
  const stop = lowerSet([
    "the", "a", "an", "this", "that", "these", "those", "it", "its", "in", "of",
    "and", "or", "we", "our", "there", "here", "what", "which", "also", "so",
  ]);
  const ws = t.split(" ").filter(Boolean);
  while (ws.length && stop.has(ws[0].toLowerCase())) ws.shift();
  while (ws.length && stop.has(ws[ws.length - 1].toLowerCase())) ws.pop();
  return clean(ws.slice(-5).join(" "));
};

const termBefore = (sentence, index) => {
  const before = clean(sentence.slice(0, index));
  if (!before) return "";
  const chunks = before.split(/\b(?:is|are|was|were|means|can be|typically|generally|broadly|loosely)\b/i);
  return trimTerm(chunks[chunks.length - 1] || before);
};

const extractDefinitions = (sentences) => {
  const defs = [];
  sentences.forEach((s) => {
    const colon = s.text.match(COLON_DEFINITION);
    if (colon) {
      defs.push({
        sentenceId: s.id,
        term: trimTerm(colon[1]),
        text: s.text,
        meaning: clean(s.text.slice(colon[0].indexOf(colon[1]) + colon[1].length).replace(/^["”'']?\s*[:—–-]\s*/, "")),
        score: 3,
      });
      return;
    }
    for (const re of DEFINITION_PATTERNS) {
      const m = s.text.match(re);
      if (!m) continue;
      const term = termBefore(s.text, m.index);
      if (!term || term.length < 3 || term.split(" ").length > 6) continue;
      if (term.split(" ").length > 1 && term.split(" ").every((w) => STOPWORDS.has(w.toLowerCase()))) continue;
      defs.push({
        sentenceId: s.id,
        term,
        text: s.text,
        meaning: clean(s.text.slice(m.index + m[0].length).replace(/^[,:"”''\s]+/, "")),
        score: 2,
      });
      return;
    }
  });

  // Best definition per term (prefer the explicit "X is defined as" ones).
  return uniqBy(
    defs.sort((a, b) => b.score - a.score || b.text.length - a.text.length),
    (d) => d.term.toLowerCase()
  ).slice(0, 10);
};

// ── Terms / proper nouns ─────────────────────────────────────
const extractTerms = (sentences, definitions) => {
  const freq = new Map();
  const add = (raw, weight, type) => {
    const t = clean(raw).replace(/^["'`(]+|["'`).,;:]+$/g, "");
    if (!t || t.length < 3 || t.length > 34) return;
    if (STOPWORDS.has(t.toLowerCase())) return;
    if (/^\d+$/.test(t)) return;
    const key = t.toLowerCase();
    const prev = freq.get(key) || { term: t, count: 0, type };
    prev.count += weight;
    if (prev.term.length < t.length && /^[A-Z]/.test(t)) prev.term = t;
    freq.set(key, prev);
  };

  sentences.forEach((s) => {
    const tokens = s.text.split(/\s+/);
    tokens.forEach((tk) => {
      const bare = tk.replace(/[^A-Za-zÀ-ÿ'-]/g, "");
      if (bare.length >= 5 && !/^\d/.test(bare) && !STOPWORDS.has(bare.toLowerCase())) {
        if (/(?:tion|sion|ity|ology|ism|ance|ence|ment|ness|ance|graphy|meters|osis)$/.test(bare.toLowerCase())) {
          add(bare, 2, "term");
        }
      }
    });

    (s.text.match(ACRONYM_RE) || []).forEach((a) => add(a, 3, "acronym"));
    (s.text.match(CAMEL_RE) || []).forEach((c) => add(c, 2, "code"));
    (s.text.match(PROPER_RE) || []).forEach((p) => {
      const ws = p.split(" ");
      if (ws.length > 1) return add(p, 3, "proper");
      // single capitals only mid-sentence (sentence-initial caps are noise)
      const idx = s.text.indexOf(p);
      if (idx > 2 && !/[.!?]\s+$/.test(s.text.slice(Math.max(0, idx - 2), idx))) add(p, 2, "proper");
    });

    // bigrams that repeat are strong technical-phrase candidates
    for (let i = 0; i < tokens.length - 1; i++) {
      const a = tokens[i].replace(/[^A-Za-zÀ-ÿ-]/g, "");
      const b = tokens[i + 1].replace(/[^A-Za-zÀ-ÿ-]/g, "");
      if (a.length >= 4 && b.length >= 4 && !STOPWORDS.has(a.toLowerCase()) && !STOPWORDS.has(b.toLowerCase())) {
        add(`${a} ${b}`, 2, "phrase");
      }
    }
  });

  definitions.forEach((d) => add(d.term, 6, "defined"));

  return [...freq.values()]
    .filter((t) => t.count >= 2 || t.type === "defined")
    .sort((a, b) => b.count - a.count || a.term.length - b.term.length)
    .slice(0, 26)
    .map((t) => ({ ...t, label: t.term }));
};

// ── Core takeaways (top 3–4 summary bullets) ─────────────────
const extractTakeaways = (sentences, terms, definitions) => {
  const termSet = new Map(terms.map((t) => [t.term.toLowerCase(), t.count]));
  const maxCount = Math.max(1, ...terms.map((t) => t.count));
  const defIds = new Set(definitions.map((d) => d.sentenceId));

  const scored = sentences
    .filter((s) => s.words >= 6 && s.words <= 42)
    .map((s, i) => {
      let score = 0;
      const ws = words(s.text).map((w) => w.toLowerCase());
      ws.forEach((w) => {
        if (termSet.has(w)) score += termSet.get(w) / maxCount;
      });
      score /= Math.sqrt(Math.max(6, s.words));

      const low = s.text.toLowerCase();
      if (SIGNAL_WORDS.some((k) => low.includes(k))) score += 0.55;
      if (defIds.has(s.id)) score += 0.35;
      if (isFactSentence(s.text)) score += 0.2;
      if (i < 4) score += 0.25; // opening framing sentences
      if (/^(in conclusion|overall|to summarize|key (?:point|takeaway))/i.test(s.text)) score += 0.7;
      if (s.words < 9) score -= 0.2;

      return { ...s, score };
    })
    .sort((a, b) => b.score - a.score);

  // de-duplicate near-identical bullets by shared key terms
  const picked = [];
  for (const s of scored) {
    const sig = new Set(
      words(s.text)
        .map((w) => w.toLowerCase())
        .filter((w) => termSet.has(w) && w.length > 5)
    );
    if (picked.length >= 4) break;
    if (picked.some((p) => {
      const ps = new Set(words(p.text).map((w) => w.toLowerCase()).filter((w) => termSet.has(w) && w.length > 5));
      const shared = [...sig].filter((x) => ps.has(x)).length;
      return shared > 0 && shared >= Math.min(sig.size, ps.size) * 0.6;
    })) continue;
    picked.push(s);
  }

  return picked.sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1))).map((s) => ({
    text: s.text,
    sentenceId: s.id,
    score: Number(s.score.toFixed(3)),
  }));
};

const buildSummary = (takeaways, definitions, terms) => {
  const head = terms.slice(0, 3).map((t) => t.term).join(", ");
  const lead = takeaways[0]?.text || definitions[0]?.text || "";
  const second = takeaways[1]?.text || "";
  const tail = lead
    ? `${lead}${second && second !== lead ? ` ${second}` : ""}`
    : head
    ? `This portion focuses on ${head}.`
    : "";
  return clean(tail).slice(0, 420);
};

// ── Inline tokenisation (for badges + recall blur) ───────────
export const tokenizeSentence = (sentence, termList) => {
  const ranges = [];
  const push = (re, type, weight) => {
    let m;
    re.lastIndex = 0;
    while ((m = re.exec(sentence))) {
      const text = m[0];
      if (!text.trim()) continue;
      ranges.push({ start: m.index, end: m.index + text.length, text, type, weight });
      if (m.index === re.lastIndex) re.lastIndex++;
    }
    void weight;
  };

  findFormulas(sentence).forEach((f) => {
    const i = sentence.indexOf(f.text);
    if (i >= 0) ranges.push({ start: i, end: i + f.text.length, text: f.text, type: "formula", weight: 4 });
  });
  push(DATE_RE, "date", 3);
  push(YEAR_RE, "date", 3);
  push(GREEK_RE, "formula", 2);

  const strong = (termList || [])
    .filter((t) => t.term && t.term.length >= 4)
    .sort((a, b) => b.term.length - a.term.length)
    .slice(0, 40);
  strong.forEach((t) => {
    const re = new RegExp(`(^|[\\s(["“'])(${escapeRe(t.term)})\\b`, "g");
    let m;
    while ((m = re.exec(sentence))) {
      const start = m.index + m[1].length;
      ranges.push({
        start,
        end: start + m[2].length,
        text: m[2],
        type: t.type === "proper" || t.type === "acronym" || t.type === "code" ? "proper" : "term",
        weight: t.type === "defined" ? 3 : 2,
      });
      if (re.lastIndex === m.index) re.lastIndex++;
    }
  });

  NUMBER_RE.lastIndex = 0;
  let nm;
  while ((nm = NUMBER_RE.exec(sentence))) {
    const start = nm.index;
    const end = start + nm[0].length;
    if (ranges.some((r) => r.type === "date" && r.start < end && r.end > start)) continue;
    if (ranges.some((r) => r.type === "formula" && r.start <= start && r.end >= end)) continue;
    ranges.push({ start, end, text: nm[0], type: "number", weight: 1 });
  }

  // Resolve overlaps: higher weight wins, then earlier/longer.
  ranges.sort((a, b) => a.start - b.start || b.weight - a.weight || (b.end - b.start) - (a.end - a.start));
  const chosen = [];
  for (const r of ranges) {
    if (chosen.some((c) => r.start < c.end && r.end > c.start)) continue;
    chosen.push(r);
  }
  chosen.sort((a, b) => a.start - b.start);

  const tokens = [];
  let cursor = 0;
  chosen.forEach((r) => {
    if (r.start > cursor) tokens.push({ text: sentence.slice(cursor, r.start), type: "plain" });
    tokens.push({ text: r.text, type: r.type });
    cursor = r.end;
  });
  if (cursor < sentence.length) tokens.push({ text: sentence.slice(cursor), type: "plain" });
  return tokens;
};


// ── MCQ generation (typed distractors + true/false) ──────────
const isYear = (t) => /^(?:1[0-9]{3}|20[0-9]{2}|3000)$/.test(t);

const yearBucket = (sentences) =>
  uniqBy(sentences.flatMap((s) => s.text.match(YEAR_RE) || []), (y) => y);

const dateBucket = (sentences) => {
  const out = [];
  sentences.forEach((s) => {
    DATE_RE.lastIndex = 0;
    let m;
    while ((m = DATE_RE.exec(s.text))) out.push(clean(m[0]));
  });
  DATE_RE.lastIndex = 0;
  return uniqBy(out, (d) => d.toLowerCase());
};

const numberBucket = (sentences) => {
  const out = [];
  sentences.forEach((s) => {
    NUMBER_RE.lastIndex = 0;
    let m;
    while ((m = NUMBER_RE.exec(s.text))) {
      const t = clean(m[0]);
      if (t && !isYear(t) && t.length <= 12) out.push(t);
    }
  });
  NUMBER_RE.lastIndex = 0;
  return uniqBy(out, (t) => t);
};

const formulaBucket = (sentences) =>
  uniqBy(sentences.flatMap((s) => findFormulas(s.text).map((f) => f.text)), (f) => f);

const len = (s) => String(s).replace(/\s/g, "").length;
const numOf = (s) => parseFloat(String(s).replace(/[^\d.-]/g, ""));
const unitOf = (s) => clean(String(s).replace(/[-+−]?\d[\d,]*(?:\.\d+)?/, ""));

const numericNeighbours = (answer, need) => {
  const num = numOf(answer);
  if (!isFinite(num)) return [];
  const out = [];
  const unit = unitOf(answer);
  const steps = [1, 2, 3, 5, 10, 0.5, 25, 100];
  for (let i = 0; out.length < need && i < steps.length * 4; i++) {
    const delta = steps[i % steps.length] * (i % 2 ? 1 : -1) * (1 + Math.floor(i / steps.length));
    const alt = Math.round((num + delta) * 100) / 100;
    if (alt <= 0 || alt === num) continue;
    const label = unit ? `${alt}${/^\w+$/.test(unit) ? " " : ""}${unit}` : String(alt);
    if (!out.includes(label)) out.push(label);
  }
  return out;
};

const yearNeighbours = (answer, need) => {
  const y = parseInt(answer, 10);
  if (!isFinite(y)) return [];
  const deltas = [-7, 5, -3, 12, -15, 9];
  return deltas.slice(0, need).map((d) => String(y + d));
};

// Picks distractors of the same type as the answer. Candidates that appear in
// the source sentence (or overlap the answer) are rejected so the question
// can't be solved by elimination or string matching.
const pickDistractors = (answer, kind, pools, count = 3, context = "") => {
  const ans = clean(answer);
  const ansLow = ans.toLowerCase();
  const ctx = clean(context).toLowerCase();
  const out = [];
  const push = (v) => {
    const val = clean(v);
    const low = val.toLowerCase();
    if (!val || out.length >= count) return;
    if (low === ansLow || out.some((o) => o.toLowerCase() === low)) return;
    if (ansLow.includes(low) || low.includes(ansLow)) return;
    if (ctx.includes(low)) return;
    out.push(val);
  };
  const wc = (s) => clean(s).split(" ").length;
  const byLength = (list) =>
    [...list].sort(
      (a, b) =>
        Math.abs(wc(a) - wc(ans)) * 100 + Math.abs(len(a) - len(ans)) -
        (Math.abs(wc(b) - wc(ans)) * 100 + Math.abs(len(b) - len(ans)))
    );

  if (kind === "year") {
    const y = numOf(ans);
    [...pools.years]
      .sort((a, b) => Math.abs(numOf(a) - y) - Math.abs(numOf(b) - y))
      .forEach(push);
    yearNeighbours(ans, count).forEach(push);
  } else if (kind === "date") {
    byLength(pools.dates).forEach(push);
    const yr = ans.match(/\d{4}/);
    if (yr) yearNeighbours(yr[0], count).forEach((y) => push(ans.replace(yr[0], y)));
  } else if (kind === "number") {
    const unit = unitOf(ans);
    const mag = (x) => Math.log10(Math.abs(x) + 1);
    const n = numOf(ans);
    pools.numbers
      .filter((x) => unitOf(x) === unit && isFinite(numOf(x)))
      .sort((a, b) => Math.abs(mag(numOf(a)) - mag(n)) - Math.abs(mag(numOf(b)) - mag(n)))
      .forEach(push);
    numericNeighbours(ans, count).forEach(push);
  } else if (kind === "formula") {
    byLength(pools.formulas).forEach(push);
  } else {
    byLength(pools[kind] || []).forEach(push);
    byLength([...pools.terms, ...pools.proper, ...pools.acronyms, ...pools.defined]).forEach(push);
  }
  return out;
};

const blankOut = (sentence, answer) => {
  const re = new RegExp(`(^|[\\s(["“'])(${escapeRe(answer)})\\b`, "i");
  if (!re.test(sentence)) return null;
  const text = sentence.replace(re, (_m, pre) => `${pre}______`);
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const negatedVariant = (text) => {
  if (/\bis not\b|\bare not\b/i.test(text)) return text.replace(/\b(is|are) not\b/i, "$1");
  if (/\bnot\b/i.test(text)) return text.replace(/\bnot\b/i, "");
  if (/\bcan\b/i.test(text)) return text.replace(/\bcan\b/i, "cannot");
  return text.replace(/\b(is|are|was|were|has|have|does)\b/i, (m) => `${m} not`);
};

const corruptNumber = (text) => {
  let changed = false;
  const out = text.replace(NUMBER_RE, (m) => {
    if (changed) return m;
    const alt = isYear(m) ? yearNeighbours(m, 1)[0] : numericNeighbours(m, 1)[0];
    if (!alt) return m;
    changed = true;
    return alt;
  });
  NUMBER_RE.lastIndex = 0;
  return changed ? out : null;
};

export const generateMcq = (sentences, terms, definitions, facts, limit = 8) => {
  const blankCap = Math.max(3, limit - 2);
  const bySentenceId = new Map(sentences.map((s) => [s.id, s]));
  const pools = {
    terms: terms.filter((t) => t.type === "term" || t.type === "phrase").map((t) => t.term),
    proper: terms.filter((t) => t.type === "proper").map((t) => t.term),
    acronyms: terms.filter((t) => t.type === "acronym" || t.type === "code").map((t) => t.term),
    defined: definitions.map((d) => d.term),
    years: yearBucket(sentences),
    dates: dateBucket(sentences),
    numbers: numberBucket(sentences),
    formulas: formulaBucket(sentences),
  };

  const source = (sentenceId, text) => ({
    sentenceId,
    text,
    para: bySentenceId.get(sentenceId)?.para ?? null,
  });

  const questions = [];
  const usedSentences = new Set();
  const usedAnswers = new Set();

  // Builds a fill-in-the-blank only when we can find 3 same-type distractors.
  const makeBlank = ({ src, answer, kind, category, term = answer }) => {
    if (usedAnswers.has(answer.toLowerCase())) return null;
    if (category === "number" && /\b(?:chapter|section|page|figure|fig|table)\.?\s*$/i.test(src.text.slice(0, src.text.indexOf(answer)))) return null;
    const question = blankOut(src.text, answer);
    if (!question) return null;
    const distractors = pickDistractors(answer, kind, pools, 3, src.text);
    if (distractors.length < 3) return null;
    usedSentences.add(src.sentenceId);
    usedAnswers.add(answer.toLowerCase());
    return { type: "blank", category, question, answer, distractors, src, term };
  };

  // 1) Fill-in-the-blank from definitions (strongest questions first).
  definitions.forEach((d) => {
    if (questions.length >= blankCap || usedSentences.has(d.sentenceId)) return;
    const kind = pools.acronyms.includes(d.term)
      ? "acronyms"
      : pools.proper.includes(d.term)
      ? "proper"
      : "defined";
    const q = makeBlank({ src: source(d.sentenceId, d.text), answer: d.term, kind, category: "definition" });
    if (q) questions.push(q);
  });

  // 2) Fill-in-the-blank from dates, numbers and formulas (kind matches the answer type).
  facts.forEach((f) => {
    if (questions.length >= blankCap || usedSentences.has(f.sentenceId)) return;
    const target = (f.tokens || []).find((tk) => tk.type === "date" || tk.type === "number" || tk.type === "formula");
    if (!target) return;
    const kind = isYear(target.text)
      ? "year"
      : target.type === "date"
      ? "date"
      : target.type === "formula"
      ? "formula"
      : "number";
    const category = target.type === "date" ? "date" : target.type === "formula" ? "formula" : "number";
    const q = makeBlank({ src: source(f.sentenceId, f.text), answer: target.text, kind, category });
    if (q) questions.push(q);
  });

  // 3) Fill-in-the-blank from top recurring terms.
  const termRanked = [...terms].sort((a, b) => b.count - a.count);
  for (const t of termRanked) {
    if (questions.length >= blankCap) break;
    const found = sentences.find(
      (s) =>
        !usedSentences.has(s.id) &&
        new RegExp(`(^|[\\s(["“'])(${escapeRe(t.term)})\\b`).test(s.text) &&
        s.words >= 8 &&
        s.words <= 34
    );
    if (!found) continue;
    const kind = t.type === "acronym" || t.type === "code" ? "acronyms" : t.type === "proper" ? "proper" : "terms";
    const q = makeBlank({ src: source(found.id, found.text), answer: t.term, kind, category: "concept" });
    if (q) questions.push(q);
  }

  // 4) True / False — mix verified statements with deliberately corrupted ones.
  const tfCandidates = [
    ...definitions.map((d) => ({ text: d.text, id: d.sentenceId, term: d.term })),
    ...facts.map((f) => ({ text: f.text, id: f.sentenceId, term: "" })),
  ].filter((s) => s.text.length >= 28 && s.text.length <= 240);

  const otherTermFor = (term, inText) => {
    const pool = [
      ...pools.defined.filter((t) => t && t !== term),
      ...pools.proper,
      ...pools.acronyms,
      ...pools.terms,
    ];
    return pool
      .filter(
        (t) =>
          t &&
          t.toLowerCase() !== term.toLowerCase() &&
          len(t) >= 4 &&
          Math.abs(len(t) - len(term)) <= Math.max(6, len(term)) &&
          !inText.toLowerCase().includes(t.toLowerCase())
      )
      .sort(
        (a, b) =>
          Math.abs(clean(a).split(" ").length - clean(term).split(" ").length) * 100 +
          Math.abs(len(a) - len(term)) -
          (Math.abs(clean(b).split(" ").length - clean(term).split(" ").length) * 100 +
            Math.abs(len(b) - len(term)))
      )[0];
  };

  let tfAdded = 0;
  const tfTotal = Math.min(3, Math.max(2, Math.round(questions.length / 3)) || 2);
  tfCandidates.forEach((cand, i) => {
    if (tfAdded >= tfTotal) return;

    let statement = null;
    let isTrue = false;

    // Alternate so a quiz always contains both "True" and "False" answers.
    if (i % 2 === 1) {
      statement = cand.text;
      isTrue = true;
    } else if (cand.term) {
      const other = otherTermFor(cand.term, cand.text);
      if (other) statement = cand.text.replace(new RegExp(escapeRe(cand.term), "i"), other);
    } else {
      statement = corruptNumber(cand.text);
    }

    if (!statement) {
      const negated = negatedVariant(cand.text);
      if (negated !== cand.text) {
        statement = negated;
        isTrue = false;
      } else {
        statement = cand.text;
        isTrue = true;
      }
    }
    if (statement.length < 24) return;

    tfAdded += 1;
    questions.push({
      type: "tf",
      category: isTrue ? "recall" : "spot-the-error",
      question: clean(statement),
      answer: isTrue ? "True" : "False",
      distractors: [],
      src: source(cand.id, cand.text),
      term: cand.term || "",
    });
  });

  return questions.slice(0, Math.max(limit, 5)).map((q, i) => {
    const options = shuffle([q.answer, ...q.distractors], 31 + i * 13);
    return {
      id: `q${i + 1}`,
      type: q.type,
      category: q.category,
      question: q.question,
      options: q.type === "tf" ? ["True", "False"] : options,
      correctAnswer: q.answer,
      explanation: clean(q.src.text),
      source: { sentenceId: q.src.sentenceId, para: q.src.para },
      term: q.term,
    };
  });
};


// ── Flashcards ───────────────────────────────────────────────
export const generateFlashcards = (sentences, terms, definitions, mcq, limit = 14) => {
  const cards = [];

  definitions.forEach((d) => {
    cards.push({
      id: `cd:${d.term.toLowerCase()}`,
      front: d.term,
      back: clean(d.meaning || d.text.replace(new RegExp(escapeRe(d.term), "i"), "")).replace(/^[,:"”''\s—-]+/, "") || d.text,
      source: d.text,
      kind: "definition",
    });
  });

  terms
    .filter((t) => t.type === "acronym" || t.type === "code")
    .slice(0, 4)
    .forEach((t) => {
      const src = sentences.find((s) => s.text.includes(t.term));
      if (src) {
        cards.push({
          id: `ct:${t.term.toLowerCase()}`,
          front: `${t.term} — what does it mean here?`,
          back: src.text,
          source: src.text,
          kind: "term",
        });
      }
    });

  mcq
    .filter((q) => q.type === "blank")
    .slice(0, 5)
    .forEach((q) => {
      cards.push({
        id: `cq:${q.id}`,
        front: q.question,
        back: q.correctAnswer,
        source: q.explanation,
        kind: "quiz",
      });
    });

  return uniqBy(cards, (c) => c.id).slice(0, limit);
};

// ── Concept graph (pure data; SVG layout lives in the UI) ────
export const buildConceptGraph = (title, terms, definitions, facts, takeaways) => {
  const center = {
    id: "center",
    label: clean(title).slice(0, 42) || "Today's Topic",
    type: "center",
    meta: `${terms.length} concepts`,
  };

  const nodes = [];
  const edges = [];

  definitions.slice(0, 5).forEach((d, i) => {
    const id = `def${i}`;
    nodes.push({
      id,
      label: d.term.slice(0, 30),
      type: "definition",
      meta: clean(d.meaning || d.text).slice(0, 120),
      detail: d.text,
      sentenceId: d.sentenceId,
    });
    edges.push({ from: "center", to: id });
  });

  facts.slice(0, 4).forEach((f, i) => {
    const id = `fact${i}`;
    const chip = (f.tokens || []).find((tk) => tk.type !== "plain");
    nodes.push({
      id,
      label: chip ? chip.text.slice(0, 26) : clean(f.text).slice(0, 24),
      type: chip?.type === "formula" ? "formula" : chip?.type === "date" ? "date" : "number",
      meta: clean(f.text).slice(0, 120),
      detail: f.text,
      sentenceId: f.sentenceId,
    });
    edges.push({ from: "center", to: id });
  });

  takeaways.slice(0, 3).forEach((t, i) => {
    const id = `key${i}`;
    nodes.push({
      id,
      label: clean(t.text).split(" ").slice(0, 5).join(" "),
      type: "takeaway",
      meta: clean(t.text).slice(0, 140),
      detail: t.text,
      sentenceId: t.sentenceId,
    });
    edges.push({ from: "center", to: id });
  });

  terms
    .filter((t) => !definitions.some((d) => d.term.toLowerCase() === t.term.toLowerCase()))
    .slice(0, 12)
    .forEach((t, i, arr) => {
      const id = `term${i}`;
      nodes.push({
        id,
        label: t.term.slice(0, 26),
        type: t.type === "acronym" || t.type === "code" ? "acronym" : t.type === "proper" ? "proper" : "concept",
        meta: `${t.count} mentions`,
        count: t.count,
      });
      // chain some leaf nodes under definition hubs for a mind-map feel
      const hub = i % 3 === 2 && nodes.find((n) => n.type === "definition") ? nodes.find((n) => n.type === "definition").id : "center";
      edges.push({ from: hub, to: id });
      void arr;
    });

  return { center, nodes, edges };
};

// ── Main entry ───────────────────────────────────────────────
export const buildNotes = (rawText, options = {}) => {
  const text = String(rawText || "").replace(/\u0000/g, " ");
  const lines = text.split(/\n/);

  const headings = [];
  lines.forEach((line, i) => {
    if (looksLikeHeading(line, i)) headings.push({ text: clean(line), index: i, level: /^\d+(?:\.\d+)*\s/.test(line.trim()) ? 2 : 1 });
  });

  const sentences = splitSentences(text);
  const definitions = extractDefinitions(sentences);
  const terms = extractTerms(sentences, definitions);
  const takeaways = extractTakeaways(sentences, terms, definitions);

  const facts = sentences
    .map((s) => {
      const tokens = collectNumbers(s.text);
      const formulas = findFormulas(s.text);
      if (!tokens.length && !formulas.length) return null;
      return {
        sentenceId: s.id,
        text: s.text,
        tokens: uniqBy([...formulas, ...tokens], (t) => t.text),
      };
    })
    .filter(Boolean)
    .slice(0, 12);

  const mcq = generateMcq(sentences, terms, definitions, facts);
  const flashcards = generateFlashcards(sentences, terms, definitions, mcq);
  const wordCount = words(text).length;

  // Reader blocks: keep paragraphs intact, tag every sentence.
  const blocks = [];
  sentences.forEach((s) => {
    const def = definitions.find((d) => d.sentenceId === s.id);
    const fact = facts.find((f) => f.sentenceId === s.id);
    const takeaway = takeaways.find((t) => t.sentenceId === s.id);
    const kind = def ? "definition" : fact ? "fact" : takeaway ? "takeaway" : "plain";
    const hasFormula = findFormulas(s.text).length > 0;
    const hasDate = testRe(DATE_RE, s.text) || testRe(YEAR_RE, s.text);
    const hasNumber = testRe(NUMBER_RE, s.text);
    const category = def
      ? "definition"
      : hasFormula
      ? "formula"
      : hasDate
      ? "date"
      : hasNumber
      ? "number"
      : takeaway
      ? "takeaway"
      : "plain";
    blocks.push({
      id: s.id,
      para: s.para,
      kind,
      category,
      text: s.text,
      term: def?.term || "",
      tokens: tokenizeSentence(s.text, terms),
    });
  });

  const questions = [
    ...definitions.slice(0, 3).map((d) => `In your own words, what does "${d.term}" mean?`),
    ...takeaways.slice(0, 2).map((t) => `Why is this important: "${clean(t.text).slice(0, 90)}"?`),
  ].slice(0, 5);

  return {
    engine: "local-pure-js",
    meta: {
      wordCount,
      sentenceCount: sentences.length,
      readMinutes: Math.max(1, Math.round(wordCount / 220)),
      generatedAt: new Date().toISOString(),
    },
    title: options.title || headings[0]?.text || clean(terms[0]?.term || "Study Notes"),
    headings,
    summary: buildSummary(takeaways, definitions, terms),
    takeaways,
    definitions,
    facts,
    terms,
    blocks,
    questions,
    mcq,
    flashcards,
    graph: buildConceptGraph(options.title || headings[0]?.text || terms[0]?.term, terms, definitions, facts, takeaways),
  };
};

// Text-only recap used by the final-day quiz.
export const buildRecap = (keyPoints = []) => {
  const points = keyPoints.map((p) => clean(p)).filter(Boolean);
  if (!points.length) return "Great job completing your study plan!";
  const top = points.slice(0, 4);
  return `${top.join(" ")} — consistent review of these ideas is what turns reading into lasting knowledge.`.slice(0, 600);
};

// Merge backend notes with locally enriched data (client helper).
export const mergeNotes = (apiNotes, local) => {
  if (!apiNotes) return local;
  return {
    ...local,
    summary: apiNotes.summary || local.summary,
    keyPoints: apiNotes.keyPoints?.length ? apiNotes.keyPoints : local.takeaways.map((t) => t.text),
    highlights: apiNotes.highlights || local.highlights || [],
    engine: local.engine,
  };
};

export default buildNotes;
