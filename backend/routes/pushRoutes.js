import express from "express";
import { z } from "zod";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validate.js";
import PushSubscription from "../models/PushSubscription.js";
import User from "../models/User.js";

const router = express.Router();

const subscribeSchema = z.object({
  endpoint: z.string().url("endpoint must be a valid URL"),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
});

// GET /api/push/vapid-public-key — frontend needs this to subscribe
router.get("/vapid-public-key", (_req, res) => {
  const key = process.env.VAPID_PUBLIC;
  if (!key) {
    return res
      .status(500)
      .json({ message: "VAPID keys not configured on server" });
  }
  res.status(200).json({ publicKey: key });
});

// POST /api/push/subscribe — save browser push subscription (upsert by endpoint)
router.post(
  "/subscribe",
  authMiddleware,
  validate(subscribeSchema),
  async (req, res, next) => {
    try {
      const { endpoint, keys } = req.body;

      await PushSubscription.findOneAndUpdate(
        { endpoint },
        { user: req.user.id, endpoint, keys },
        { upsert: true, new: true, runValidators: true }
      );

      res.status(201).json({ message: "Push subscription saved" });
    } catch (error) {
      next(error);
    }
  }
);

// DELETE /api/push/unsubscribe — remove a subscription by endpoint
router.delete("/unsubscribe", authMiddleware, async (req, res, next) => {
  try {
    const { endpoint } = req.body;
    if (!endpoint) {
      return res.status(400).json({ message: "endpoint is required" });
    }
    await PushSubscription.findOneAndDelete({
      endpoint,
      user: req.user.id,
    });
    res.status(200).json({ message: "Subscription removed" });
  } catch (error) {
    next(error);
  }
});

export default router;
