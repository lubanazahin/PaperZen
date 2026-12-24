import express from "express";
import cors from "cors";
import helmet from "helmet";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import planRoutes from "./routes/planRoutes.js";
import dayRoutes from "./routes/dayRoutes.js";
import pushRoutes from "./routes/pushRoutes.js";
import cronRoutes from "./routes/cronRoutes.js";

// Load environment variables (.env)
try {
  process.loadEnvFile();
} catch {
  // Silently continue if .env is absent (e.g. production env vars injected externally)
}

const app = express();

// Trust Vercel / reverse-proxy headers (required for express-rate-limit)
app.set("trust proxy", 1);

// Security & parsing middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Ensure MongoDB connection is ready before handling API requests
app.use(async (_req, _res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/plans", planRoutes);
app.use("/api/days", dayRoutes);
app.use("/api/push", pushRoutes);
app.use("/api/cron", cronRoutes);

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, message: "PaperZen API is running 🚀" });
});
app.get("/", (_req, res) => {
  res.json({ message: "PaperZen API is running 🚀" });
});

// Global error handler — MUST be last middleware (4 params)
app.use((err, _req, res, _next) => {
  console.error("Unhandled Error:", err.message);
  const status = err.statusCode || 500;
  res.status(status).json({
    message: status === 500 ? "Internal server error" : err.message,
  });
});

if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`🚀 Server is running on port ${PORT}`);
  });
}

export default app;
