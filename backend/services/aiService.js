import DailyPortion from "../models/DailyPortion.js";

const STOPWORDS = new Set([
  "about", "above", "after", "again", "against", "all", "also", "among", "and",
  "another", "any", "are", "around", "because", "been", "before", "being",
  "below", "between", "both", "but", "can", "cannot", "could", "did", "does",
  "doing", "done", "down", "during", "each", "either", "enough", "even", "ever",
  "every", "few", "first", "for", "found", "from", "further", "get", "give",
  "goes", "going", "good", "got", "great", "had", "has", "have", "having",
  "here", "hers", "herself", "him", "himself", "his", "how", "however", "into",
  "its", "itself", "just", "keep", "know", "large", "last", "least", "less",
  "like", "likely", "made", "make", "makes", "making", "many", "may", "mean",
  "means", "might", "more", "most", "mostly", "much", "must", "need", "needs",
  "neither", "never", "new", "next", "none", "not", "now", "often", "once",
  "one", "only", "onto", "other", "others", "our", "ours", "out", "over",
  "own", "page", "pages", "part", "parts", "per", "perhaps", "put", "quite",
  "rather", "really", "right", "said", "same", "say", "says", "see", "seem",
  "seems", "seen", "several", "shall", "she", "should", "show", "shown",
  "shows", "since", "small", "some", "someone", "something", "sometimes",
  "still", "such", "take", "taken", "takes", "tell", "than", "that", "the",
  "their", "theirs", "them", "themselves", "then", "there", "therefore",
  "these", "they", "thing", "things", "think", "this", "those", "though",
  "three", "through", "thus", "time", "times", "together", "too", "toward",
  "towards", "two", "under", "until", "upon", "use", "used", "uses", "using",
  "usually", "very", "want", "was", "way", "ways", "well", "were", "what",
  "whatever", "when", "where", "whereas", "whether", "which", "while", "who",
  "whom", "whose", "why", "will", "with", "within", "without", "work", "works",
  "would", "yet", "you", "your", "yours",
]);

const WEAK_CONCEPT_WORDS = new Set([
  "allows", "applies", "based", "called", "complex", "creates", "different",
  "given", "helps", "important", "improves", "includes", "introduce", "known",
  "large", "learn", "learning", "makes", "provides", "reduces", "requires",
  "simple", "single", "specific", "standard", "updates", "using", "various",
]);

const FALLBACK_DISTRACTORS = [
  "Algorithm",
  "Structure",
  "Framework",
  "Analysis",
  "Function",
  "Process",
  "Variable",
  "Concept",
  "Method",
  "System",
];

const cleanText = (text) =>
  (text || "")
    .replace(/\r\n/g, "\n")
    .replace(/--\s*\d+\s+of\s+\d+\s*--/gi, " ")
    .replace(/\bpage\s+\d+\b/gi, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

const splitSentences = (text) => {
  const normalized = cleanText(text)
    .replace(/\n+/g, ". ")
    .replace(/\s+/g, " ");

  const raw = normalized.split(/(?<=[.!?])\s+/);
  const seen = new Set();
  const sentences = [];

  for (const part of raw) {
    const s = part.trim().replace(/^[-•*\d.)\s]+/, "").trim();
    if (s.length < 35 || s.length > 320) continue;
    const alphaRatio = (s.match(/[a-zA-Z]/g) || []).length / s.length;
    if (alphaRatio < 0.55) continue;

    const key = s.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      sentences.push(s);
    }
  }

  return sentences;
};

const extractWordFreq = (text) => {
  const freq = new Map();
  const words = (text || "").toLowerCase().match(/\b[a-z]{4,}\b/g) || [];
  for (const w of words) {
    if (STOPWORDS.has(w)) continue;
    freq.set(w, (freq.get(w) || 0) + 1);
  }
  return freq;
};

const scoreSentence = (sentence, wordFreq) => {
  const words = sentence.toLowerCase().match(/\b[a-z]{4,}\b/g) || [];
  if (words.length < 5) return 0;

  let score = 0;
  for (const w of words) {
    score += wordFreq.get(w) || 0;
  }
  score = score / Math.sqrt(words.length);

  // Boost definition-style and explanatory sentences
  if (/\b(is defined as|refers to|means|consists of|represents|is a|are the)\b/i.test(sentence)) {
    score *= 1.35;
  }
  if (sentence.includes(":") || sentence.includes("—")) {
    score *= 1.15;
  }
  if (sentence.length >= 60 && sentence.length <= 210) {
    score *= 1.1;
  }

  return score;
};

const extractTerms = (text, sentences, wordFreq) => {
  const terms = [];
  const seenTerms = new Set();

  // 1. Look for explicit "Term is defined as / refers to / : ..." patterns
  for (const s of sentences) {
    const defMatch = s.match(
      /^([A-Z][A-Za-z0-9\s-]{2,35}?)\s+(?:is defined as|refers to|means|is the|is a|are)\s+(.{15,140})/
    );
    if (defMatch) {
      const term = defMatch[1].trim();
      const desc = defMatch[2].trim().replace(/[.]+$/, "");
      const key = term.toLowerCase();
      if (!seenTerms.has(key) && term.split(/\s+/).length <= 4) {
        seenTerms.add(key);
        terms.push(`${term}: ${desc}`);
      }
    }

    const colonMatch = s.match(/^([A-Za-z][A-Za-z0-9\s-]{2,30}):\s+(.{15,140})/);
    if (colonMatch) {
      const term = colonMatch[1].trim();
      const desc = colonMatch[2].trim().replace(/[.]+$/, "");
      const key = term.toLowerCase();
      if (!seenTerms.has(key) && term.split(/\s+/).length <= 4) {
        seenTerms.add(key);
        terms.push(`${term}: ${desc}`);
      }
    }

    if (terms.length >= 6) break;
  }

  // 2. Fill remaining slots with top domain keywords (preferring distinct sentences)
  if (terms.length < 5) {
    const sortedKeywords = [...wordFreq.entries()]
      .filter(([word]) => !WEAK_CONCEPT_WORDS.has(word))
      .sort((a, b) => b[1] - a[1])
      .map(([word]) => word);
    const usedSentences = new Set();

    for (const kw of sortedKeywords) {
      if (seenTerms.has(kw)) continue;
      seenTerms.add(kw);
      const label = kw.charAt(0).toUpperCase() + kw.slice(1);
      const example =
        sentences.find(
          (s) => !usedSentences.has(s) && new RegExp(`\\b${kw}\\b`, "i").test(s)
        ) || sentences.find((s) => new RegExp(`\\b${kw}\\b`, "i").test(s));
      if (example) usedSentences.add(example);
      terms.push(
        example
          ? `${label} — ${example.slice(0, 110)}${example.length > 110 ? "…" : ""}`
          : label
      );
      if (terms.length >= 6) break;
    }
  }

  return terms;
};

const buildReviewQuestions = (terms, wordFreq) => {
  const questions = [];

  for (const item of terms.slice(0, 2)) {
    const termName = item.split(/[:—]/)[0].trim();
    if (termName) {
      questions.push(
        `What is ${termName}, and why is it important in this section?`
      );
    }
  }

  const topWords = [...wordFreq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([w]) => w);

  if (topWords.length > 0 && questions.length < 3) {
    questions.push(
      `How do ${topWords.slice(0, 2).join(" and ")} relate to the main idea of this portion?`
    );
  }

  if (questions.length < 2) {
    questions.push("Summarize the core concepts from today's reading in your own words.");
  }

  return questions.slice(0, 3);
};

/**
 * Generates structured study notes locally from extracted text (no external AI API required).
 */
export const generateNote = async (text) => {
  if (!text || !text.trim()) {
    return { summary: "", keyPoints: [], terms: [], questions: [] };
  }

  const sentences = splitSentences(text);
  if (sentences.length === 0) {
    const snippet = cleanText(text).slice(0, 240);
    return {
      summary: snippet,
      keyPoints: snippet ? [snippet] : [],
      terms: [],
      questions: ["What are the main ideas covered in this portion?"],
    };
  }

  const wordFreq = extractWordFreq(sentences.join(" "));

  const ranked = sentences
    .map((sentence, index) => ({
      sentence,
      index,
      score: scoreSentence(sentence, wordFreq),
    }))
    .sort((a, b) => b.score - a.score);

  const summaryItems = ranked
    .slice(0, Math.min(3, ranked.length))
    .sort((a, b) => a.index - b.index);
  const summary = summaryItems.map((item) => item.sentence).join(" ");

  const summarySet = new Set(summaryItems.map((i) => i.index));
  const keyPointPool = ranked.filter((item) => !summarySet.has(item.index));
  const chosenPoints = (keyPointPool.length >= 3 ? keyPointPool : ranked)
    .slice(0, Math.min(6, ranked.length))
    .sort((a, b) => a.index - b.index)
    .map((item) => item.sentence);

  const terms = extractTerms(text, sentences, wordFreq);
  const questions = buildReviewQuestions(terms, wordFreq);

  return {
    summary,
    keyPoints: chosenPoints.length > 0 ? chosenPoints : [sentences[0]],
    terms,
    questions,
  };
};

const shuffleArray = (arr) => {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

/**
 * Generates final day recap + 5 MCQ questions locally from accumulated keyPoints.
 */
export const generateFinalRecapAndQuiz = async (keyPoints) => {
  if (!Array.isArray(keyPoints) || keyPoints.length === 0) {
    return {
      recap: "Great job completing your study plan!",
      questions: [],
    };
  }

  const cleanPoints = [...new Set(keyPoints.map((kp) => kp.trim()).filter(Boolean))];
  const recap = cleanPoints.slice(0, 4).join(" ");

  const allText = cleanPoints.join(" ");
  const wordFreq = extractWordFreq(allText);
  const candidateKeywords = [...wordFreq.entries()]
    .filter(([w]) => w.length >= 5 && !WEAK_CONCEPT_WORDS.has(w))
    .sort((a, b) => b[1] - a[1])
    .map(([w]) => w);

  const formatOpt = (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();

  const questions = [];
  const usedTargets = new Set();

  for (const point of cleanPoints) {
    if (questions.length >= 5) break;

    const wordsInPoint = (point.match(/\b[a-zA-Z]{5,}\b/g) || [])
      .map((w) => w.toLowerCase())
      .filter(
        (w) =>
          !STOPWORDS.has(w) &&
          !WEAK_CONCEPT_WORDS.has(w) &&
          !usedTargets.has(w)
      );

    if (wordsInPoint.length === 0) continue;

    // Pick the most characteristic keyword in this key point
    wordsInPoint.sort((a, b) => (wordFreq.get(b) || 0) - (wordFreq.get(a) || 0));
    const targetLower = wordsInPoint[0];
    usedTargets.add(targetLower);

    const blanked = point.replace(
      new RegExp(`\\b${targetLower}\\b`, "i"),
      "________"
    );
    const correctAnswer = formatOpt(targetLower);

    const distractors = [];
    for (const kw of candidateKeywords) {
      if (kw === targetLower) continue;
      const opt = formatOpt(kw);
      if (!distractors.includes(opt) && opt !== correctAnswer) {
        distractors.push(opt);
      }
      if (distractors.length === 3) break;
    }

    for (const fb of FALLBACK_DISTRACTORS) {
      if (distractors.length >= 3) break;
      if (fb !== correctAnswer && !distractors.includes(fb)) {
        distractors.push(fb);
      }
    }

    questions.push({
      question: `Fill in the missing key concept: "${blanked}"`,
      options: shuffleArray([correctAnswer, ...distractors]),
      correctAnswer,
    });
  }

  return {
    recap: recap || "Great job completing your study plan!",
    questions,
  };
};

/**
 * Processes all pending (or failed) portions of a plan locally.
 */
export const generateNotesForPlanInBackground = async (planId) => {
  try {
    const portions = await DailyPortion.find({
      planId,
      notesStatus: { $in: ["pending", "failed"] },
    }).sort({ dayNumber: 1 });

    for (const portion of portions) {
      if (!portion.extractedText) {
        portion.notesStatus = "ready";
        portion.notesError = "";
        await portion.save();
        continue;
      }

      try {
        const generated = await generateNote(portion.extractedText);
        portion.notes = {
          ...portion.notes,
          summary: generated.summary,
          keyPoints: generated.keyPoints,
          terms: generated.terms,
          questions: generated.questions,
        };
        portion.notesStatus = "ready";
        portion.notesError = "";
        await portion.save();
      } catch (err) {
        console.error(
          `Note generation failed for portion ${portion._id}:`,
          err.message
        );
        portion.notesStatus = "failed";
        portion.notesError = err.message;
        await portion.save();
      }
    }
  } catch (err) {
    console.error("Local note generation error:", err.message);
  }
};
