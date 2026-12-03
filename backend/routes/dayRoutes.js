import express from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validate.js";
import { updateDaySchema, markDoneSchema } from "../middleware/schemas.js";
import {
  getDayById,
  updateDay,
  markDayDone,
  retryDayNotes,
} from "../controllers/dayController.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/:id", getDayById);
router.patch("/:id", validate(updateDaySchema), updateDay);
router.post("/:id/done", validate(markDoneSchema), markDayDone);
router.post("/:id/generate-notes", retryDayNotes);

export default router;
