import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import planRoutes from "./routes/planRoutes.js";
import dayRoutes from "./routes/dayRoutes.js";
import pushRoutes from "./routes/pushRoutes.js";
import cronRoutes, { runDueNotifications } from "./routes/cronRoutes.js";

// Load environment variables (.env)
try {
  process.loadEnvFile();
} catch {
  // Silently continue if .env is absent (e.g. production env vars injected externally)
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, "..", "dist");
const distIndex = path.join(distDir, "index.html");

const app = express();
app.set("trust proxy", 1);

// Security & parsing middleware (allow Firebase popups + PWA service worker)
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
  })
);
app.use(cors());
app.use(express.json());

// Ensure MongoDB connection is active before handling API routes
app.use("/api", async (_req, _res, next) => {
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

// Health check (JSON when no frontend bundle exists or on /api/health)
app.get("/api/health", (_req, res) => {
  res.json({ message: "PaperZen API is running" });
});

if (fs.existsSync(distIndex)) {
  app.use(
    express.static(distDir, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith("sw.js")) {
          res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
          res.setHeader("Service-Worker-Allowed", "/");
        }
      },
    })
  );

  // SPA fallback for React Router routes (/login, /dashboard, /create-plan, /study, etc.)
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(distIndex);
  });
} else {
  app.get("/", (_req, res) => {
    res.json({ message: "PaperZen API is running 🚀" });
  });
}

// Global error handler — MUST be last middleware (4 params)
app.use((err, _req, res, _next) => {
  console.error("Unhandled Error:", err.message);
  const status = err.statusCode || 500;
  res.status(status).json({
    message: status === 500 ? "Internal server error" : err.message,
  });
});

if (!process.env.VERCEL) {
  connectDB();

  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`🚀 Server is running on port ${PORT}`);

    // Run due-notification check every minute when running as a persistent server
    const startMinuteScheduler = () => {
      const msUntilNextMinute = 60000 - (Date.now() % 60000) + 250;
      setTimeout(() => {
        runDueNotifications().catch((err) =>
          console.error("Local cron error:", err.message)
        );
        setInterval(() => {
          runDueNotifications().catch((err) =>
            console.error("Local cron error:", err.message)
          );
        }, 60000);
      }, msUntilNextMinute);
    };
    startMinuteScheduler();
  });
}

export default app;
