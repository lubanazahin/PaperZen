import mongoose from "mongoose";

const dailyPortionSchema = new mongoose.Schema(
  {
    planId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "Plan",
    },
    dayNumber: {
      type: Number,
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    pageStart: {
      type: Number,
      required: true,
    },
    pageEnd: {
      type: Number,
      required: true,
    },
    extractedText: {
      type: String,
      default: "",
    },
    notesStatus: {
      type: String,
      enum: ["pending", "ready", "failed"],
      default: "pending",
    },
    notesError: {
      type: String,
      default: "",
    },
    scheduledTime: {
      type: String, // e.g. "09:00"
      default: null,
    },
    notifiedAt: {
      type: Date,
      default: null,
    },
    actualStartTime: {
      type: Date,
      default: null,
    },
    actualEndTime: {
      type: Date,
      default: null,
    },
    durationMinutes: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ["pending", "in-progress", "completed"],
      default: "pending",
    },
    notes: {
      summary: { type: String, default: "" },
      keyPoints: [{ type: String }],
      terms: [{ type: String }],
      questions: [{ type: String }],
      concepts: [{ type: String }],
      examples: [{ type: String }],
    },
  },
  {
    timestamps: true,
  }
);

dailyPortionSchema.index({ planId: 1, dayNumber: 1 });

const DailyPortion = mongoose.model("DailyPortion", dailyPortionSchema);
export default DailyPortion;
