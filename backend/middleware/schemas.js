import { z } from "zod";

const NOTIFY_TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export const createPlanSchema = z.object({
  title: z.string().trim().min(2, "Title must be at least 2 characters"),
  daysToFinish: z.coerce
    .number()
    .int()
    .min(1, "daysToFinish must be at least 1"),
  startDate: z
    .string()
    .refine((d) => !isNaN(Date.parse(d)), "startDate must be a valid date")
    .refine(
      (d) => new Date(d) >= new Date(new Date().toDateString()),
      "startDate must be today or in the future"
    ),
  totalPages: z.coerce.number().int().min(1).optional(),
  fileUrl: z.string().url().optional().or(z.literal("")),
  notifyTime: z
    .string()
    .regex(NOTIFY_TIME_REGEX, "notifyTime must be HH:MM (e.g. 08:30)")
    .optional(),
  timezone: z.string().optional(),
  lowTimeMode: z.coerce.boolean().optional(),
  studyTimes: z
    .array(
      z.object({
        time: z
          .string()
          .regex(NOTIFY_TIME_REGEX, "studyTimes time must be HH:MM"),
        label: z.string().optional(),
      })
    )
    .optional(),
});

export const updatePlanSchema = z
  .object({
    title: z.string().trim().min(2).optional(),
    notifyTime: z
      .string()
      .regex(NOTIFY_TIME_REGEX, "notifyTime must be HH:MM")
      .optional(),
    timezone: z.string().optional(),
    lowTimeMode: z.coerce.boolean().optional(),
    status: z.enum(["active", "completed", "paused"]).optional(),
    endDate: z
      .string()
      .refine((d) => !isNaN(Date.parse(d)), "endDate must be a valid date")
      .refine(
        (d) => new Date(d) >= new Date(new Date().toDateString()),
        "endDate must be today or in the future"
      )
      .optional(),
    studyTimes: z
      .array(
        z.object({
          time: z
            .string()
            .regex(NOTIFY_TIME_REGEX, "studyTimes time must be HH:MM"),
          label: z.string().optional(),
        })
      )
      .optional(),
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
