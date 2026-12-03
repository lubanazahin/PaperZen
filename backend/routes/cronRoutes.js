import express from "express";
import { DateTime } from "luxon";
import Plan from "../models/Plan.js";
import DailyPortion from "../models/DailyPortion.js";
import User from "../models/User.js";
import { sendToUser } from "../services/pushService.js";

const router = express.Router();

// Verify cron secret from header
const verifyCronSecret = (req, res, next) => {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return res
      .status(500)
      .json({ message: "CRON_SECRET is not set on server" });
  }
  if (req.headers["x-cron-secret"] !== secret) {
    return res.status(401).json({ message: "Unauthorized: invalid cron secret" });
  }
  next();
};

/**
 * Checks all active plans and sends push notifications for any plan whose
 * configured notifyTime or studyTimes matches the current minute (in plan timezone).
 */
export const runDueNotifications = async () => {
  const activePlans = await Plan.find({ status: "active" });

  let sent = 0;
  let skipped = 0;

  await Promise.all(
    activePlans.map(async (plan) => {
      try {
        const tz = plan.timezone || "Asia/Dhaka";
        const now = DateTime.now().setZone(tz);
        const currentHHMM = now.toFormat("HH:mm");
        const currentMinuteKey = now.toFormat("yyyy-MM-dd HH:mm");

        // Match either any configured studyTimes slot or the primary notifyTime
        const targetTimes = new Set(
          plan.studyTimes?.length > 0
            ? plan.studyTimes
                .map((s) => (s.time || "").slice(0, 5))
                .filter(Boolean)
            : [(plan.notifyTime || "08:30").slice(0, 5)]
        );

        if (!targetTimes.has(currentHHMM)) {
          skipped++;
          return;
        }

        // Find today's earliest undone portion
        const portion = await DailyPortion.findOne({
          planId: plan._id,
          status: { $ne: "completed" },
          date: {
            $gte: new Date(now.startOf("day").toISO()),
            $lte: new Date(now.endOf("day").toISO()),
          },
        }).sort({ dayNumber: 1 });

        if (!portion) {
          skipped++;
          return;
        }

        // Dedup within the same minute so multiple daily slots (e.g. AM + PM) can both fire
        if (portion.notifiedAt) {
          const lastNotifiedKey = DateTime.fromJSDate(new Date(portion.notifiedAt), {
            zone: tz,
          }).toFormat("yyyy-MM-dd HH:mm");
          if (lastNotifiedKey === currentMinuteKey) {
            skipped++;
            return;
          }
        }

        const user = await User.findById(plan.userId).select("name");
        const shortBody = plan.lowTimeMode
          ? `Today: pages ${portion.pageStart}–${portion.pageEnd} (${
              portion.pageEnd - portion.pageStart + 1
            } pages)`
          : `📖 Time to study "${plan.title}"! Today: pages ${portion.pageStart}–${portion.pageEnd}.`;

        await sendToUser(plan.userId, {
          title: `PaperZen Reminder${user ? ` for ${user.name}` : ""}`,
          body: shortBody,
          url: `/days/${portion._id}`,
        });

        portion.notifiedAt = new Date();
        await portion.save();

        sent++;
      } catch (err) {
        console.error(`Cron error for plan ${plan._id}:`, err.message);
      }
    })
  );

  return { sent, skipped };
};

/**
 * POST /api/cron/send-due
 * Called by cron-job.org every minute with header: x-cron-secret: <value>
 */
router.post("/send-due", verifyCronSecret, async (_req, res, next) => {
  try {
    const result = await runDueNotifications();
    res.status(200).json({ message: "Cron job completed", ...result });
  } catch (error) {
    next(error);
  }
});

export default router;
