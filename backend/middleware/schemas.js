import { z } from "zod";

const NOTIFY_TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

const optionalBoolean = z.preprocess((val) => {
  if (val === undefined || val === null || val === "") return undefined;
  if (typeof val === "boolean") return val;
  if (typeof val === "string") {
    const lower = val.trim().toLowerCase();
    if (lower === "true" || lower === "1") return true;
    if (lower === "false" || lower === "0") return false;
  }
  return val;
}, z.boolean().optional());

const studyTimesSchema = z.preprocess((val) => {
  if (typeof val === "string") {
    try {
      return JSON.parse(val);
    } catch {
      return val;
    }
  }
  return val;
}, z.array(z.object({ time: z.string().regex(NOTIFY_TIME_REGEX, "studyTimes time must be HH:MM"), label: z.string().optional() })).optional());

const isTodayOrFuture = (value) => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return false;
  const todayUtcMidnight = new Date();
  todayUtcMidnight.setUTCHours(0, 0, 0, 0);
  // Allow 12h grace for UTC-negative client dates
  return parsed.getTime() >= todayUtcMidnight.getTime() - 12 * 60 * 60 * 1000;
};

export const createPlanSchema = z.object({
  title: z.string().trim().min(2, "Title must be at least 2 characters"),
  daysToFinish: z.coerce
    .number()
    .int()
    .min(1, "daysToFinish must be at least 1"),
  startDate: z
    .string()
    .refine((d) => !isNaN(Date.parse(d)), "startDate must be a valid date")
    .refine(isTodayOrFuture, "startDate must be today or in the future"),
  totalPages: z.coerce.number().int().min(1).optional(),
  fileUrl: z.string().url().optional().or(z.literal("")),
  notifyTime: z
    .string()
    .regex(NOTIFY_TIME_REGEX, "notifyTime must be HH:MM (e.g. 08:30)")
    .optional(),
  timezone: z.string().optional(),
  lowTimeMode: optionalBoolean,
  studyTimes: studyTimesSchema,
});

export const updatePlanSchema = z
  .object({
    title: z.string().trim().min(2).optional(),
    notifyTime: z
      .string()
      .regex(NOTIFY_TIME_REGEX, "notifyTime must be HH:MM")
      .optional(),
    timezone: z.string().optional(),
    lowTimeMode: optionalBoolean,
    status: z.enum(["active", "completed", "paused"]).optional(),
    endDate: z
      .string()
      .refine((d) => !isNaN(Date.parse(d)), "endDate must be a valid date")
      .refine(isTodayOrFuture, "endDate must be today or in the future")
      .optional(),
    studyTimes: studyTimesSchema,
  })
  .strict();

export const updateDaySchema = z
  .object({
    scheduledTime: z
      .string()
      .regex(NOTIFY_TIME_REGEX, "scheduledTime must be HH:MM")
      .optional(),
    status: z.enum(["pending", "in-progress", "completed"]).optional(),
    notes: z
      .object({
        summary: z.string().optional(),
        keyPoints: z.array(z.string()).optional(),
        terms: z.array(z.string()).optional(),
        questions: z.array(z.string()).optional(),
        concepts: z.array(z.string()).optional(),
        examples: z.array(z.string()).optional(),
      })
      .optional(),
  })
  .strict();

export const markDoneSchema = z.object({
  durationMinutes: z.coerce.number().min(0).optional(),
});
