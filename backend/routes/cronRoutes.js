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
 * POST /api/cron/send-due
 * Called by cron-job.org every minute with header: x-cron-secret: <value>
 *
 * Logic:
 * 1. Load all active plans.
 * 2. For each plan, check if current time (in plan timezone) matches notifyTime (HH:MM).
 * 3. Find today's undone DailyPortion with notifiedAt = null.
 * 4. Send push notification and set notifiedAt = now (dedup guard).
 */
router.post("/send-due", verifyCronSecret, async (req, res, next) => {
  try {
    const activePlans = await Plan.find({ status: "active" });

    let sent = 0;
    let skipped = 0;

    await Promise.all(
      activePlans.map(async (plan) => {
        try {
          const tz = plan.timezone || "Asia/Dhaka";
          const now = DateTime.now().setZone(tz);
          const currentHHMM = now.toFormat("HH:mm");
          const planNotifyTime = (plan.notifyTime || "08:30").slice(0, 5);

          // Only send if current minute matches the plan's notify time
          if (currentHHMM !== planNotifyTime) {
            skipped++;
            return;
          }

          const todayKey = now.startOf("day").toISO();

          // Find today's undone portion that hasn't been notified yet
          const portion = await DailyPortion.findOne({
            planId: plan._id,
            status: { $ne: "completed" },
            notifiedAt: null,
            date: {
              $gte: new Date(now.startOf("day").toISO()),
              $lte: new Date(now.endOf("day").toISO()),
            },
          });

          if (!portion) {
            skipped++;
            return;
          }

          // Build notification payload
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

          // Mark as notified so we don't send again this minute
          portion.notifiedAt = new Date();
          await portion.save();

          sent++;
        } catch (err) {
          console.error(`Cron error for plan ${plan._id}:`, err.message);
        }
      })
    );

    res.status(200).json({ message: "Cron job completed", sent, skipped });
  } catch (error) {
    next(error);
  }
});

export default router;
