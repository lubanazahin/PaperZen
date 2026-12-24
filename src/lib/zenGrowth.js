// ============================================================
// zenGrowth.js – 5-stage Zen Botanical growth logic & local Zen stats
// ============================================================

export const QUIZ_PASS_THRESHOLD = 60; // % required to pass daily quiz

export const ZEN_STAGES = [
  {
    stage: 1,
    key: "seed",
    name: "Zen Seed",
    shortName: "Seed",
    description: "A quiet beginning. Complete your first day to awaken the seed.",
    nextHint: "Reach a 1-day streak or 15% completion",
    accent: "#a3a3a3",
  },
  {
    stage: 2,
    key: "sprout",
    name: "Tender Sprout",
    shortName: "Sprout",
    description: "First roots take hold. Keep your daily rhythm alive.",
    nextHint: "Reach a 3-day streak or 40% completion",
    accent: "#d4d4d4",
  },
  {
    stage: 3,
    key: "sapling",
    name: "Zen Sapling",
    shortName: "Sapling",
    description: "Steady focus shapes the trunk. Your habit is growing strong.",
    nextHint: "Reach a 7-day streak or 70% completion",
    accent: "#e5e5e5",
  },
  {
    stage: 4,
    key: "bloom",
    name: "Blooming Zen Tree",
    shortName: "Blooming",
    description: "Deep consistency blossoms into effortless clarity.",
    nextHint: "Reach a 14-day streak or 95% completion",
    accent: "#f5f5f5",
  },
  {
    stage: 5,
    key: "golden",
    name: "Monochrome Mastery",
    shortName: "Mastery",
    description: "Unshakable mastery. Your mind and garden radiate calm.",
    nextHint: "Peak Zen Mastery achieved",
    accent: "#ffffff",
  },
];

/**
 * Determines the current 1–5 Zen botanical stage from streak & completion %.
 */
export function getZenStage(streak = 0, completionPercent = 0) {
  const s = Math.max(0, Number(streak) || 0);
  const p = Math.max(0, Math.min(100, Number(completionPercent) || 0));

  let index = 0;
  if (s >= 14 || p >= 95 || (s >= 10 && p >= 80)) {
    index = 4;
  } else if (s >= 7 || p >= 70) {
    index = 3;
  } else if (s >= 3 || p >= 40) {
    index = 2;
  } else if (s >= 1 || p >= 15) {
    index = 1;
  }

  const current = ZEN_STAGES[index];
  const nextStage = ZEN_STAGES[index + 1] || null;

  // Approximate progress toward the next stage (0–100)
  let progressToNext = 100;
  if (index === 0) {
    progressToNext = Math.min(99, Math.round(Math.max(s * 100, (p / 15) * 100)));
  } else if (index === 1) {
    progressToNext = Math.min(
      99,
      Math.round(Math.max(((s - 1) / 2) * 100, ((p - 15) / 25) * 100))
    );
  } else if (index === 2) {
    progressToNext = Math.min(
      99,
      Math.round(Math.max(((s - 3) / 4) * 100, ((p - 40) / 30) * 100))
    );
  } else if (index === 3) {
    progressToNext = Math.min(
      99,
      Math.round(Math.max(((s - 7) / 7) * 100, ((p - 70) / 25) * 100))
    );
  }

  return {
    ...current,
    streak: s,
    completionPercent: p,
    nextStage,
    progressToNext: Math.max(0, progressToNext),
  };
}

const QUIZ_PREFIX = "pz_quiz_";
const CARDS_KEY = "pz_zen_cards";

function safeParse(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function getQuizResult(dayId) {
  if (!dayId || typeof window === "undefined") return null;
  return safeParse(localStorage.getItem(`${QUIZ_PREFIX}${dayId}`), null);
}

export function saveQuizResult(dayId, { percent, correctCount, total }) {
  if (!dayId || typeof window === "undefined") return null;
  const passed = percent >= QUIZ_PASS_THRESHOLD;
  const prev = getQuizResult(dayId);
  const record = {
    dayId,
    percent,
    correctCount,
    total,
    passed: passed || Boolean(prev?.passed),
    bestPercent: Math.max(percent, prev?.bestPercent || 0),
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(`${QUIZ_PREFIX}${dayId}`, JSON.stringify(record));
  return record;
}

export function getUnlockedZenCards() {
  if (typeof window === "undefined") return [];
  const list = safeParse(localStorage.getItem(CARDS_KEY), []);
  return Array.isArray(list) ? list : [];
}

export function getDailyZenCard(dayId) {
  if (!dayId) return null;
  return getUnlockedZenCards().find((c) => c.dayId === dayId) || null;
}

export function unlockDailyZenCard(cardData) {
  if (!cardData?.dayId || typeof window === "undefined") return null;
  const existing = getUnlockedZenCards();
  const prev = existing.find((c) => c.dayId === cardData.dayId);
  const card = {
    ...prev,
    ...cardData,
    unlockedAt: prev?.unlockedAt || new Date().toISOString(),
  };
  const updated = [card, ...existing.filter((c) => c.dayId !== cardData.dayId)].slice(0, 30);
  localStorage.setItem(CARDS_KEY, JSON.stringify(updated));
  return card;
}

export function getAggregateZenMetrics(plans = []) {
  const maxPlanStreak = plans.reduce((max, p) => Math.max(max, p.streak || 0), 0);
  const avgCompletion =
    plans.length > 0
      ? Math.round(
          plans.reduce((sum, p) => sum + (p.progressPercent || 0), 0) / plans.length
        )
      : 0;

  const cards = getUnlockedZenCards();
  const latestCard = cards[0] || null;
  const cardBestStreak = cards.reduce((max, c) => Math.max(max, c.streak || 0), 0);
  const streak = Math.max(maxPlanStreak, cardBestStreak);

  // Compute average quiz accuracy from saved quiz results or cards
  let accuracySum = 0;
  let accuracyCount = 0;
  if (typeof window !== "undefined") {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(QUIZ_PREFIX)) {
        const item = safeParse(localStorage.getItem(k), null);
        if (item && typeof item.bestPercent === "number") {
          accuracySum += item.bestPercent;
          accuracyCount += 1;
        }
      }
    }
  }
  const quizAccuracy =
    accuracyCount > 0
      ? Math.round(accuracySum / accuracyCount)
      : latestCard?.quizAccuracy ?? null;

  return {
    streak,
    completionPercent: avgCompletion,
    quizAccuracy,
    unlockedCount: cards.length,
    latestCard,
  };
}
