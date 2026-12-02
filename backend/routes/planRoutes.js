import express from "express";
import rateLimit from "express-rate-limit";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { uploadPdf } from "../middleware/upload.js";
import { validate } from "../middleware/validate.js";
import { createPlanSchema, updatePlanSchema } from "../middleware/schemas.js";
import {
  createPlan,
  getPlans,
  getPlanById,
  getDaysForPlan,
  getTodayPortion,
  updatePlan,
  redistributePlan,
  deletePlan,
} from "../controllers/planController.js";

const router = express.Router();

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many upload requests, please try again later" },
});

router.use(authMiddleware);

// PDF upload goes through multer first (multipart), then zod validates text fields
router.post("/", uploadLimiter, uploadPdf, validate(createPlanSchema), createPlan);
router.get("/", getPlans);
router.get("/:id", getPlanById);
router.get("/:id/days", getDaysForPlan);
router.get("/:id/today", getTodayPortion);
router.put("/:id", validate(updatePlanSchema), updatePlan);
router.patch("/:id", validate(updatePlanSchema), updatePlan);
router.post("/:id/redistribute", redistributePlan);
router.delete("/:id", deletePlan);

export default router;
