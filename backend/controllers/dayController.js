import DailyPortion from "../models/DailyPortion.js";
import Quiz from "../models/Quiz.js";
import { getOwnedPlan } from "./planController.js";
import {
  generateFinalRecapAndQuiz,
  generateNote,
} from "../services/aiService.js";
import { calculatePercent, calculateStreak } from "../utils/streak.js";

// GET /api/days/:id — get single day portion (+ final day recap/quiz if last day)
export const getDayById = async (req, res, next) => {
  try {
    const portion = await DailyPortion.findById(req.params.id);
    if (!portion) {
      return res.status(404).json({ message: "Day portion not found" });
    }

    const plan = await getOwnedPlan(portion.planId, req.user.id);

    // Auto-generate local notes if pending or previously failed
    if (portion.notesStatus !== "ready" && portion.extractedText) {
      const generated = await generateNote(portion.extractedText);
      portion.notes = {
        ...portion.notes.toObject(),
        summary: generated.summary,
        keyPoints: generated.keyPoints,
        terms: generated.terms,
        questions: generated.questions,
      };
      portion.notesStatus = "ready";
      portion.notesError = "";
      await portion.save();
    }

    let finalRecap = null;
    let practiceQuiz = [];

    if (portion.dayNumber === plan.daysToFinish) {
      const existingQuiz = await Quiz.findOne({ portionId: portion._id });
      if (existingQuiz && existingQuiz.questions?.length > 0) {
        finalRecap = { quiz: existingQuiz };
      } else {
        const allPortions = await DailyPortion.find({ planId: plan._id }).sort({
          dayNumber: 1,
        });
        // Ensure all portions have local notes ready before building final quiz
        for (const p of allPortions) {
          if (p.notesStatus !== "ready" && p.extractedText) {
            const g = await generateNote(p.extractedText);
            p.notes = {
              ...p.notes.toObject(),
              summary: g.summary,
              keyPoints: g.keyPoints,
              terms: g.terms,
              questions: g.questions,
            };
            p.notesStatus = "ready";
            p.notesError = "";
            await p.save();
          }
        }
        const allKeyPoints = allPortions.flatMap(
          (p) => p.notes?.keyPoints || []
        );
        const generated = await generateFinalRecapAndQuiz(allKeyPoints);
        const quiz = existingQuiz
          ? await Quiz.findByIdAndUpdate(
              existingQuiz._id,
              { questions: generated.questions },
              { new: true }
            )
          : await Quiz.create({
              portionId: portion._id,
              questions: generated.questions,
            });
        finalRecap = { recap: generated.recap, quiz };
      }
    } else if (portion.notes?.keyPoints?.length > 0) {
      const dayQuiz = await generateFinalRecapAndQuiz(portion.notes.keyPoints);
      practiceQuiz = dayQuiz.questions;
    }

    res.status(200).json({ day: portion, finalRecap, practiceQuiz });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/days/:id — edit notes or scheduledTime
export const updateDay = async (req, res, next) => {
  try {
    const portion = await DailyPortion.findById(req.params.id);
    if (!portion) {
      return res.status(404).json({ message: "Day portion not found" });
    }

    await getOwnedPlan(portion.planId, req.user.id);

    const { notes, scheduledTime, status } = req.body;
    if (notes) {
      portion.notes = { ...portion.notes.toObject(), ...notes };
    }
    if (scheduledTime !== undefined) {
      portion.scheduledTime = scheduledTime;
    }
    if (status && ["pending", "in-progress", "completed"].includes(status)) {
      portion.status = status;
    }

    await portion.save();
    res.status(200).json({ message: "Day portion updated", portion });
  } catch (error) {
    next(error);
  }
};

// POST /api/days/:id/done — mark portion completed + return updated progress & streak
export const markDayDone = async (req, res, next) => {
  try {
    const portion = await DailyPortion.findById(req.params.id);
    if (!portion) {
      return res.status(404).json({ message: "Day portion not found" });
    }

    const plan = await getOwnedPlan(portion.planId, req.user.id);

    const now = new Date();
    portion.status = "completed";
    portion.actualEndTime = now;

    if (req.body.durationMinutes !== undefined) {
      portion.durationMinutes = Number(req.body.durationMinutes) || 0;
    } else if (portion.actualStartTime) {
      portion.durationMinutes = Math.max(
        1,
        Math.round((now - new Date(portion.actualStartTime)) / 60000)
      );
    }

    await portion.save();

    const allPortions = await DailyPortion.find({ planId: plan._id });
    const donePortions = allPortions.filter((p) => p.status === "completed");
    const doneDays = donePortions.length;

    if (doneDays >= plan.daysToFinish && plan.status !== "completed") {
      plan.status = "completed";
      await plan.save();
    }

    const progress = {
      doneDays,
      totalDays: plan.daysToFinish,
      percent: calculatePercent(doneDays, plan.daysToFinish),
      streak: calculateStreak(
        donePortions.map((p) => p.actualEndTime || p.updatedAt),
        plan.timezone
      ),
    };

    res.status(200).json({
      message: "Day marked as completed",
      portion,
      percent: progress.percent,
      streak: progress.streak,
      progress,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/days/:id/generate-notes — retry or generate AI notes for one portion
export const retryDayNotes = async (req, res, next) => {
  try {
    const portion = await DailyPortion.findById(req.params.id);
    if (!portion) {
      return res.status(404).json({ message: "Day portion not found" });
    }

    await getOwnedPlan(portion.planId, req.user.id);

    if (!portion.extractedText) {
      return res.status(400).json({ message: "No extracted text for this portion" });
    }

    try {
      const generated = await generateNote(portion.extractedText);
      portion.notes = {
        ...portion.notes.toObject(),
        summary: generated.summary,
        keyPoints: generated.keyPoints,
        terms: generated.terms,
        questions: generated.questions,
      };
      portion.notesStatus = "ready";
      portion.notesError = "";
      await portion.save();

      res.status(200).json({ message: "Notes generated", day: portion });
    } catch (err) {
      portion.notesStatus = "failed";
      portion.notesError = err.message;
      await portion.save();
      res.status(502).json({ message: err.message, day: portion });
    }
  } catch (error) {
    next(error);
  }
};
