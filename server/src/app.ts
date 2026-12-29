import cookieParser from "cookie-parser";
import express, { Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";

import webhookRoutes from "./routes/webhookRoutes.js";
import githubRoutes from "./routes/githubRoutes.js";
import errorMiddleware from "./middleware/errorMiddleware.js";
import healthRoutes from "./routes/healthRoutes.js";
import rateLimitMiddleware from "./middleware/rateLimitMiddleware.js";
import authRoutes from "./routes/authRoutes.js";

const app = express();
app.set("trust proxy", 1);

app.use(helmet());
app.use(cookieParser());
app.use(rateLimitMiddleware);

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);

// Webhook BEFORE express.json() for signature verification.
app.use("/api/webhooks", webhookRoutes);

// Normal JSON requests.
app.use(express.json());

// API routes.
app.use("/api/github", githubRoutes);
app.use("/health", healthRoutes);
app.use("/api/auth", authRoutes);

// Root route.
app.get("/", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "AI PR Reviewer Backend is running",
  });
});

// Error middleware must be last.
app.use(errorMiddleware);

export default app;
