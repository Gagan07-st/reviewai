
import express, { Request, Response } from "express";
import mongoose from "mongoose";

const router = express.Router();

router.get("/", (_req: Request, res: Response) => {
  const isDatabaseConnected = mongoose.connection.readyState === 1;

  const status = isDatabaseConnected ? "healthy" : "unhealthy";

  return res.status(isDatabaseConnected ? 200 : 503).json({
    success: isDatabaseConnected,
    status,
    services: {
      database: isDatabaseConnected ? "connected" : "disconnected",
    },
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

export default router;
