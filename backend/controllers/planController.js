import { DateTime } from "luxon";
import Plan from "../models/Plan.js";
import DailyPortion from "../models/DailyPortion.js";
import { extractPages } from "../services/pdfService.js";
import { splitPagesIntoDays } from "../services/plannerService.js";
import { generateNotesForPlanInBackground } from "../services/aiService.js";
import { calculatePercent, calculateStreak } from "../utils/streak.js";

/**
 * Ownership helper: verifies the plan exists (404) and belongs to userId (403).
 */
export const getOwnedPlan = async (planId, userId) => {
  const plan = await Plan.findById(planId);
  if (!plan) {
    const err = new Error("Plan not found");
    err.statusCode = 404;
    throw err;
  }

  if (plan.userId.toString() !== userId.toString()) {
    const err = new Error("Forbidden: you do not have access to this plan");
    err.statusCode = 403;
    throw err;
  }

  return plan;
};

const buildProgress = (portions, totalDays, timezone = "Asia/Dhaka") => {
  const donePortions = portions.filter((p) => p.status === "completed");
  const doneDays = donePortions.length;
  const doneDates = donePortions.map((p) => p.actualEndTime || p.updatedAt);

  return {
    doneDays,
    totalDays,
    percent: calculatePercent(doneDays, totalDays),
    streak: calculateStreak(doneDates, timezone),
  };
};

// POST /api/plans — Upload PDF (or totalPages fallback) + create Plan + DailyPortions
export const createPlan = async (req, res, next) => {
  let createdPlan = null;

  try {
    const userId = req.user.id;
    const {
      title,
      fileUrl = "",
      totalPages: bodyTotalPages,
      daysToFinish: rawDays,
      startDate,
      studyTimes: rawStudyTimes,
      notifyTime,
      timezone,
      lowTimeMode,
    } = req.body;

    const daysToFinish = Number(rawDays);
    if (!title || !daysToFinish || !startDate) {
      return res.status(400).json({
        message: "title, daysToFinish, and startDate are required",
      });
    }

    let studyTimes = [];
    if (typeof rawStudyTimes === "string") {
      try {
        studyTimes = JSON.parse(rawStudyTimes);
      } catch {
        studyTimes = [];
      }
    } else if (Array.isArray(rawStudyTimes)) {
      studyTimes = rawStudyTimes;
    }

    let totalPages = Number(bodyTotalPages);
    let dayChunks = [];

    if (req.file) {
      const pages = await extractPages(req.file.buffer);
      totalPages = pages.length;
      dayChunks = splitPagesIntoDays(pages, daysToFinish);
    } else {
      if (!totalPages || totalPages < 1) {
        return res.status(400).json({
          message: "Either a PDF file or totalPages is required",
        });
      }

      const effectiveDays = Math.min(daysToFinish, totalPages);
      const pagesPerDay = Math.ceil(totalPages / effectiveDays);

      for (let i = 0; i < effectiveDays; i++) {
        const from = i * pagesPerDay + 1;
        const to = Math.min((i + 1) * pagesPerDay, totalPages);
        if (from > totalPages) break;

        dayChunks.push({
          dayNumber: i + 1,
          pageRange: { from, to },
          text: "",
        });
      }
    }

    const effectiveDays = dayChunks.length;
    const tz = timezone || "Asia/Dhaka";
    const parsedStart = DateTime.fromISO(String(startDate).slice(0, 10), { zone: tz });
    const baseStart = (parsedStart.isValid ? parsedStart : DateTime.now().setZone(tz)).set({
      hour: 12,
      minute: 0,
      second: 0,
      millisecond: 0,
    });
    const start = baseStart.toJSDate();
    const end = baseStart.plus({ days: effectiveDays - 1 }).toJSDate();

    createdPlan = await Plan.create({
      userId,
      title,
      fileUrl,
      totalPages,
      daysToFinish: effectiveDays,
      startDate: start,
      endDate: end,
      notifyTime: notifyTime || "08:30",
      timezone: tz,
      lowTimeMode: Boolean(lowTimeMode === true || lowTimeMode === "true"),
      studyTimes,
      status: "active",
    });

    const scheduledTime =
      studyTimes.length > 0 ? studyTimes[0].time : notifyTime || "08:30";

    const portions = dayChunks.map((chunk, index) => {
      const portionDate = baseStart.plus({ days: index }).toJSDate();

      return {
        planId: createdPlan._id,
        dayNumber: chunk.dayNumber,
        date: portionDate,
        pageStart: chunk.pageRange.from,
        pageEnd: chunk.pageRange.to,
        extractedText: chunk.text,
        notesStatus: chunk.text ? "pending" : "ready",
        scheduledTime,
        status: "pending",
      };
    });

    await DailyPortion.insertMany(portions);

    // Generate smart study notes locally right away (no external API needed)
    if (req.file) {
      await generateNotesForPlanInBackground(createdPlan._id);
    }

    const dailyPortions = await DailyPortion.find({ planId: createdPlan._id }).sort({
      dayNumber: 1,
    });

    res.status(201).json({
      message: "Plan created with daily portions",
      plan: createdPlan,
      dailyPortions,
    });
  } catch (error) {
    if (createdPlan) {
      await Plan.findByIdAndDelete(createdPlan._id).catch(() => {});
    }
    next(error);
  }
};

// GET /api/plans — all plans for logged-in user (with progressPercent)
export const getPlans = async (req, res, next) => {
  try {
    const plans = await Plan.find({ userId: req.user.id }).sort({ createdAt: -1 });

    // Enrich each plan with progressPercent
    const enriched = await Promise.all(
      plans.map(async (plan) => {
        const portions = await DailyPortion.find({ planId: plan._id });
        const progress = buildProgress(portions, plan.daysToFinish, plan.timezone);
        return { ...plan.toObject(), progressPercent: progress.percent };
      })
    );

    res.status(200).json({ plans: enriched });
  } catch (error) {
    next(error);
  }
};

// GET /api/plans/:id — single plan + progress
export const getPlanById = async (req, res, next) => {
  try {
    const plan = await getOwnedPlan(req.params.id, req.user.id);
    const dailyPortions = await DailyPortion.find({ planId: plan._id }).sort({
      dayNumber: 1,
    });

    const progress = buildProgress(
      dailyPortions,
      plan.daysToFinish,
      plan.timezone
    );

    res.status(200).json({
      plan: { ...plan.toObject(), progressPercent: progress.percent },
      dailyPortions,
      progress,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/plans/:id/days — all daily portions for a plan
export const getDaysForPlan = async (req, res, next) => {
  try {
    const plan = await getOwnedPlan(req.params.id, req.user.id);
    const days = await DailyPortion.find({ planId: plan._id }).sort({ dayNumber: 1 });
    res.status(200).json({ days });
  } catch (error) {
    next(error);
  }
};

// GET /api/plans/:id/today — today's portion in plan timezone
export const getTodayPortion = async (req, res, next) => {
  try {
    const plan = await getOwnedPlan(req.params.id, req.user.id);
    const portions = await DailyPortion.find({ planId: plan._id }).sort({
      dayNumber: 1,
    });

    const todayKey = DateTime.now().setZone(plan.timezone || "Asia/Dhaka").toISODate();

    let todayPortion = portions.find((p) => {
      const pKey = DateTime.fromJSDate(new Date(p.date), {
        zone: plan.timezone || "Asia/Dhaka",
      }).toISODate();
      return pKey === todayKey;
    });

    // Fallback to the earliest incomplete portion if today's date isn't matched
    if (!todayPortion) {
      todayPortion = portions.find((p) => p.status !== "completed") || null;
    }

    const progress = buildProgress(portions, plan.daysToFinish, plan.timezone);

    res.status(200).json({ todayPortion, progress });
  } catch (error) {
    next(error);
  }
};

// PATCH / PUT /api/plans/:id — update plan settings (notifyTime, title, status, etc.)
export const updatePlan = async (req, res, next) => {
  try {
    await getOwnedPlan(req.params.id, req.user.id);

    const allowedUpdates = {};
    const fields = [
      "title",
      "notifyTime",
      "timezone",
      "lowTimeMode",
      "status",
      "studyTimes",
      "endDate",
    ];
    for (const key of fields) {
      if (req.body[key] !== undefined) {
        allowedUpdates[key] = req.body[key];
      }
    }

    const plan = await Plan.findByIdAndUpdate(req.params.id, allowedUpdates, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({ message: "Plan updated", plan });
  } catch (error) {
    next(error);
  }
};

// POST /api/plans/:id/redistribute — re-split missed + remaining undone portions from today
export const redistributePlan = async (req, res, next) => {
  try {
    const plan = await getOwnedPlan(req.params.id, req.user.id);
    const portions = await DailyPortion.find({ planId: plan._id }).sort({
      dayNumber: 1,
    });

    const tz = plan.timezone || "Asia/Dhaka";
    const todayStart = DateTime.now().setZone(tz).startOf("day");

    const donePortions = portions.filter((p) => p.status === "completed");
    const undonePortions = portions.filter((p) => p.status !== "completed");

    if (undonePortions.length === 0) {
      return res.status(200).json({
        message: "All portions are already completed",
        plan,
        dailyPortions: portions,
      });
    }

    // Build page-level list from undone portions
    const undonePages = undonePortions.map((p) => ({
      page: p.pageStart,
      pageEnd: p.pageEnd,
      text: p.extractedText || "",
    }));

    const endDt = plan.endDate
      ? DateTime.fromJSDate(new Date(plan.endDate), { zone: tz }).startOf("day")
      : todayStart.plus({ days: undonePortions.length - 1 });

    const remainingDays = Math.max(
      1,
      Math.round(endDt.diff(todayStart, "days").days) + 1
    );

    const reSplit = splitPagesIntoDays(undonePages, remainingDays);
    const startDayNum = donePortions.length + 1;

    const newPortionsData = reSplit.map((chunk, idx) => {
      const targetDate = todayStart.plus({ days: idx }).toJSDate();
      // Find matching original pageEnd for the last page in this bucket
      const lastOrig = undonePages.find((up) => up.page === chunk.pageRange.to);

      return {
        planId: plan._id,
        dayNumber: startDayNum + idx,
        date: targetDate,
        pageStart: chunk.pageRange.from,
        pageEnd: lastOrig ? lastOrig.pageEnd : chunk.pageRange.to,
        extractedText: chunk.text,
        notesStatus: chunk.text ? "pending" : "ready",
        scheduledTime: plan.notifyTime || "08:30",
        status: "pending",
      };
    });

    await DailyPortion.deleteMany({
      planId: plan._id,
      status: { $ne: "completed" },
    });

    await DailyPortion.insertMany(newPortionsData);

    await generateNotesForPlanInBackground(plan._id);

    plan.daysToFinish = donePortions.length + newPortionsData.length;
    await plan.save();

    const updatedPortions = await DailyPortion.find({ planId: plan._id }).sort({
      dayNumber: 1,
    });

    res.status(200).json({
      message: "Undone portions redistributed from today",
      plan,
      dailyPortions: updatedPortions,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/plans/:id — delete plan + all related DailyPortions
export const deletePlan = async (req, res, next) => {
  try {
    const plan = await getOwnedPlan(req.params.id, req.user.id);
    await Plan.findByIdAndDelete(plan._id);
    await DailyPortion.deleteMany({ planId: plan._id });

    res.status(200).json({ message: "Plan and its portions deleted" });
  } catch (error) {
    next(error);
  }
};
