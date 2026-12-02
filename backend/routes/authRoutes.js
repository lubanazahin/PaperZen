import express from "express";
import rateLimit from "express-rate-limit";
import {
  register,
  login,
  registerSchema,
  loginSchema,
} from "../controllers/authController.js";
import { validate } from "../middleware/validate.js";

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit each IP to 10 login requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many login attempts, please try again later" },
});

router.post("/register", validate(registerSchema), register);
router.post("/login", loginLimiter, validate(loginSchema), login);

export default router;
