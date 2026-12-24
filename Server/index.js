import express from "express";
import dotenv from "dotenv";
dotenv.config();
import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import cookieParser from "cookie-parser";
import ConnectDB from "./Configs/ConnectDB.js";
import { ensureDb } from "./Middleware/ensureDb.js";
import authRouter from "./Routes/auth.route.js";
import userRouter from "./Routes/user.route.js";
import embedRouter from "./Routes/embed.route.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set("trust proxy", 1);

const allowedOrigins = new Set(
  [
    "http://localhost:5173",
    "http://localhost:3000",
    process.env.CLIENT_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : null,
  ].filter(Boolean)
);

const publicWidgetCors = cors({
  origin: "*",
  credentials: false,
});

const dashboardCors = cors((req, callback) => {
  const origin = req.header("Origin");
  const host = req.header("Host");
  const isSameHost =
    origin &&
    host &&
    (origin === `https://${host}` || origin === `http://${host}`);

  if (!origin || isSameHost || allowedOrigins.has(origin)) {
    return callback(null, { origin: true, credentials: true });
  }
  return callback(null, { origin: false });
});

app.use(express.json({ limit: "4mb" }));
app.use(cookieParser());

// Public embed widget & endpoints (accessible from any host website)
app.get("/widget.js", publicWidgetCors, (req, res) => {
  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache");
  res.sendFile(path.join(__dirname, "Public", "widget.js"));
});
app.use("/api/embed", publicWidgetCors, ensureDb, embedRouter);

// Dashboard API routes (same-origin / allowlisted origins + credentials)
app.get(["/", "/api/health"], dashboardCors, (req, res) => {
  res.json({ ok: true, message: "Hello from Ronin Server" });
});
app.use("/api/auth", dashboardCors, ensureDb, authRouter);
app.use("/api/user", dashboardCors, userRouter);

if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 8000;
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    ConnectDB().catch((err) => console.error("Error connecting to MongoDB", err));
  });
}

export default app;
