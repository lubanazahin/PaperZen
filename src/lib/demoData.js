// ============================================================
// demoData.js – Pre-loaded "Instant Try Without Login" sample workspace
// ============================================================

export const DEMO_PLAN = {
  _id: "demo-plan-deep-learning",
  title: "The Science of Deep Learning & Memory",
  daysToFinish: 7,
  totalPages: 112,
  progressPercent: 43,
  streak: 3,
  status: "active",
};

export const DEMO_DAY = {
  _id: "demo-day-3",
  planId: DEMO_PLAN._id,
  dayNumber: 3,
  pageStart: 24,
  pageEnd: 38,
  wordCount: 2450,
  status: "pending",
  extractedText: `Chapter 3: The Science of Deep Learning & Memory

Memory Consolidation is the neurological process by which temporary fragile traces in the Hippocampus are stabilized into durable long-term networks across the Neocortex. Unlike passive rereading, which creates an illusion of competence, Active Recall forces the brain to reconstruct retrieval pathways, strengthening synaptic connections every time a memory is retrieved.

Spaced Repetition leverages the Spacing Effect discovered by Hermann Ebbinghaus in 1885. By reviewing material right before the forgetting curve drops below 70%, each retrieval resets decay and flattens the curve. Intervals typically expand from 1 day to 3 days, 7 days, and 21 days.

Working Memory is the brain's active scratchpad, holding roughly 4 chunks of information at once. Chunking groups isolated facts into meaningful schemas so complex ideas occupy a single slot in Working Memory. Interleaving—mixing related problem types rather than blocking one topic—improves discrimination and long-term transfer by 25% to 40% in controlled studies.

Deep Sleep and Slow-Wave Sleep replay hippocampal firing patterns at high speed, transferring daytime study into cortical storage. Studying for 25 minutes using the Pomodoro Technique followed by a 5-minute rest prevents cognitive fatigue and preserves encoding quality.

Key Formula: Retention R(t) = e^(-t / S), where t is elapsed time and S is memory stability.`,
};

export const DEMO_CONCEPT_MAP = {
  center: {
    id: "consolidation",
    label: "Long-Term Mastery",
    detail:
      "Durable knowledge stored across neocortical networks, accessible under pressure.",
  },
  nodes: [
    {
      id: "active-recall",
      label: "Active Recall",
      x: 115,
      y: 62,
      color: "#111111",
      detail:
        "Retrieving answers from memory without looking strengthens neural pathways far more than rereading.",
    },
    {
      id: "spaced-rep",
      label: "Spaced Repetition",
      x: 385,
      y: 62,
      color: "#262626",
      detail:
        "Reviewing just before forgetting (Day 1 → 3 → 7 → 21) flattens the Ebbinghaus forgetting curve.",
    },
    {
      id: "chunking",
      label: "Chunking",
      x: 82,
      y: 210,
      color: "#404040",
      detail:
        "Compresses scattered facts into a single meaningful schema inside Working Memory (4-slot limit).",
    },
    {
      id: "interleaving",
      label: "Interleaving",
      x: 418,
      y: 210,
      color: "#525252",
      detail:
        "Alternating related topics during practice boosts pattern recognition and transfer by 25–40%.",
    },
    {
      id: "sleep",
      label: "Slow-Wave Sleep",
      x: 250,
      y: 268,
      color: "#171717",
      detail:
        "Replays hippocampal traces to the neocortex overnight, locking in daytime study.",
    },
  ],
};

export const DEMO_QUIZ = [
  {
    id: "dq1",
    type: "blank",
    category: "Retrieval",
    question:
      "Unlike passive rereading, ________ forces the brain to reconstruct retrieval pathways and strengthens synaptic connections.",
    options: [
      "Active Recall",
      "Highlighting",
      "Blocked Practice",
      "Cramming",
    ],
    correctAnswer: "Active Recall",
    explanation:
      "Active Recall forces the brain to reconstruct retrieval pathways, strengthening synaptic connections every time a memory is retrieved.",
  },
  {
    id: "dq2",
    type: "blank",
    category: "Spaced Repetition",
    question:
      "The Spacing Effect was first systematically documented by Hermann Ebbinghaus in ________.",
    options: ["1885", "1920", "1956", "1998"],
    correctAnswer: "1885",
    explanation:
      "Spaced Repetition leverages the Spacing Effect discovered by Hermann Ebbinghaus in 1885 to flatten the forgetting curve.",
  },
  {
    id: "dq3",
    type: "blank",
    category: "Cognitive Load",
    question:
      "Working Memory acts as an active scratchpad that typically holds roughly ________ chunks of information at once.",
    options: ["4", "12", "20", "50"],
    correctAnswer: "4",
    explanation:
      "Working Memory holds roughly 4 chunks at once; Chunking groups isolated facts into schemas so complex ideas fit cleanly.",
  },
  {
    id: "dq4",
    type: "tf",
    category: "Practice Strategy",
    question:
      "Interleaving—mixing related problem types—improves long-term transfer compared to blocking a single topic.",
    options: ["True", "False"],
    correctAnswer: "True",
    explanation:
      "Interleaving improves discrimination and long-term transfer by 25% to 40% in controlled studies.",
  },
  {
    id: "dq5",
    type: "blank",
    category: "Neuroscience",
    question:
      "During Slow-Wave Sleep, memories are transferred from the Hippocampus to long-term storage in the ________.",
    options: ["Neocortex", "Cerebellum", "Amygdala", "Brainstem"],
    correctAnswer: "Neocortex",
    explanation:
      "Memory Consolidation stabilizes temporary traces from the Hippocampus into durable long-term networks across the Neocortex.",
  },
];
