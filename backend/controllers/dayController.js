import DailyPortion from "../models/DailyPortion.js";
import Quiz from "../models/Quiz.js";
import { getOwnedPlan } from "./planController.js";
import { generateFinalRecapAndQuiz } from "../services/aiService.js";
import { calculatePercent, calculateStreak } from "../utils/streak.js";

// GET /api/days/:id — get single day portion (+ final day recap/quiz if last day)
export const getDayById = async (req, res, next) => {
  try {
    const portion = await DailyPortion.findById(req.params.id);
    if (!portion) {
      return res.status(404).json({ message: "Day portion not found" });
    }

    const plan = await getOwnedPlan(portion.planId, req.user.id);

    let finalRecap = null;
    if (portion.dayNumber === plan.daysToFinish) {
      const existingQuiz = await Quiz.findOne({ portionId: portion._id });
      if (existingQuiz) {
        finalRecap = { quiz: existingQuiz };
      } else if (process.env.LLM_API_KEY) {
        const allPortions = await DailyPortion.find({ planId: plan._id }).sort({
          dayNumber: 1,
        });
        const allKeyPoints = allPortions.flatMap(
          (p) => p.notes?.keyPoints || []
        );
        try {
          const generated = await generateFinalRecapAndQuiz(allKeyPoints);
          const quiz = await Quiz.create({
            portionId: portion._id,
            questions: generated.questions,
          });
          finalRecap = { recap: generated.recap, quiz };
        } catch (err) {
          console.error("Final recap generation failed:", err.message);
        }
      }
    }

    res.status(200).json({ day: portion, finalRecap });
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
