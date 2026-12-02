import { z } from "zod";
import DailyPortion from "../models/DailyPortion.js";

const noteSchema = z.object({
  summary: z.string().default(""),
  keyPoints: z.array(z.string()).min(1),
  terms: z.array(z.string()).default([]),
  questions: z.array(z.string()).default([]),
});

const recapQuizSchema = z.object({
  recap: z.string(),
  questions: z.array(
    z.object({
      question: z.string(),
      options: z.array(z.string()).min(2),
      correctAnswer: z.string(),
    })
  ),
});

const MAX_CHUNK_CHARS = 10000;
const CONCURRENCY_LIMIT = 3;

const callLLM = async (prompt) => {
  const apiKey = process.env.LLM_API_KEY;
  if (!apiKey) {
    throw new Error("LLM_API_KEY is not configured");
  }

  const apiUrl =
    process.env.LLM_API_URL || "https://api.openai.com/v1/chat/completions";
  const model = process.env.LLM_MODEL || "gpt-4o-mini";

  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "system",
          content:
            "You are a concise study assistant. Always respond with valid JSON only, with no markdown code fences.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.3,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`LLM API error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const raw = data.choices?.[0]?.message?.content?.trim() || "";
  const cleaned = raw.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  return JSON.parse(cleaned);
};

const chunkText = (text, maxChars = MAX_CHUNK_CHARS) => {
  if (!text || text.length <= maxChars) return [text];
  const chunks = [];
  for (let i = 0; i < text.length; i += maxChars) {
    chunks.push(text.slice(i, i + maxChars));
  }
  return chunks;
};

/**
 * Generates structured study notes from extracted text.
 * Retries once if JSON parsing or Zod validation fails.
 */
export const generateNote = async (text) => {
  if (!text || !text.trim()) {
    return { summary: "", keyPoints: [], terms: [], questions: [] };
  }

  const chunks = chunkText(text);
  let sourceText = text;

  // Summarize large texts in chunks before final note generation
  if (chunks.length > 1) {
    const summaries = [];
    for (const chunk of chunks) {
      const partPrompt = `Summarize the key facts and concepts from this study excerpt as JSON: {"summary": "..."}\n\nText:\n${chunk}`;
      const parsed = await callLLM(partPrompt);
      if (parsed.summary) summaries.push(parsed.summary);
    }
    sourceText = summaries.join("\n\n");
  }

  const prompt = `Create study notes from the text below. Return ONLY valid JSON with this exact shape:
{
  "summary": "2-3 sentence summary",
  "keyPoints": ["5 to 7 concise key points"],
  "terms": ["important terms or definitions"],
  "questions": ["2 to 3 review questions"]
}

Text:
${sourceText}`;

  let lastError = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const rawJson = await callLLM(prompt);
      return noteSchema.parse(rawJson);
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError;
};

/**
 * Generates final day recap + MCQ quiz from accumulated keyPoints.
 */
export const generateFinalRecapAndQuiz = async (keyPoints) => {
  if (!Array.isArray(keyPoints) || keyPoints.length === 0) {
    return {
      recap: "Great job completing your study plan!",
      questions: [],
    };
  }

  const prompt = `Based on these study key points, create a concise overall recap and 5 multiple-choice review questions.
Return ONLY valid JSON:
{
  "recap": "3-5 sentence overall recap",
  "questions": [
    {
      "question": "...",
      "options": ["A", "B", "C", "D"],
      "correctAnswer": "A"
    }
  ]
}

Key Points:
${keyPoints.map((kp, i) => `${i + 1}. ${kp}`).join("\n")}`;

  const rawJson = await callLLM(prompt);
  return recapQuizSchema.parse(rawJson);
};

/**
 * Processes all pending portions of a plan in the background with limited concurrency.
 */
export const generateNotesForPlanInBackground = async (planId) => {
  if (!process.env.LLM_API_KEY) {
    console.warn("Skipping background AI notes: LLM_API_KEY is not set");
    return;
  }

  try {
    const portions = await DailyPortion.find({
      planId,
      notesStatus: "pending",
    }).sort({ dayNumber: 1 });

    for (let i = 0; i < portions.length; i += CONCURRENCY_LIMIT) {
      const batch = portions.slice(i, i + CONCURRENCY_LIMIT);

      await Promise.all(
        batch.map(async (portion) => {
          if (!portion.extractedText) {
            portion.notesStatus = "ready";
            await portion.save();
            return;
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
            await portion.save();
          } catch (err) {
            console.error(
              `AI note failed for portion ${portion._id}:`,
              err.message
            );
            portion.notesStatus = "failed";
            await portion.save();
          }
        })
      );
    }
  } catch (err) {
    console.error("Background AI note generation error:", err.message);
  }
};
