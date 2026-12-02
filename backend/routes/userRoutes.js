import express from "express";
import User from "../models/User.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { signToken } from "../controllers/authController.js";

const router = express.Router();

// POST /api/users/sync — Firebase/OAuth login-er por user ke MongoDB te save/update + JWT return
router.post("/sync", async (req, res, next) => {
  try {
    const { uid, email, name } = req.body;

    if (!uid || !email || !name) {
      return res.status(400).json({ message: "uid, email, and name are required" });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Match by uid or email so OAuth and JWT accounts stay unified
    let user = await User.findOne({
      $or: [{ uid }, { email: normalizedEmail }],
    });

    if (user) {
      user.uid = uid;
      user.name = name.trim();
      await user.save();
    } else {
      user = await User.create({
        uid,
        email: normalizedEmail,
        name: name.trim(),
        role: "user",
      });
    }

    const token = signToken(user);

    res.status(200).json({
      message: "User synced successfully",
      token,
      user: {
        id: user._id,
        uid: user.uid,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/users/me — logged-in user-er info pawa (JWT protected)
router.get("/me", authMiddleware, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json(user);
  } catch (error) {
    next(error);
  }
});

// PUT /api/users/me/fcm-token — notification token save kora (JWT protected)
router.put("/me/fcm-token", authMiddleware, async (req, res, next) => {
  try {
    const { fcmToken } = req.body;

    if (!fcmToken) {
      return res.status(400).json({ message: "fcmToken is required" });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { fcmToken },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({ message: "FCM token updated", user });
  } catch (error) {
    next(error);
  }
});

export default router;
