
import "dotenv/config";
import type { Server } from "node:http";
import mongoose from "mongoose";

import "./config/env.js";

import app from "./app.js";
import connectDB from "./config/db.js";
import redisConnection from "./config/redis.js";
import logger from "./config/logger.js";
import { prReviewQueue } from "./queues/prReviewQueue.js";

import {
  startPRReviewWorker,
  closePRReviewWorker,
} from "./workers/prReviewWorker.js";

const PORT = Number(process.env.PORT) || 5000;

let server: Server | null = null;
let shutdownPromise: Promise<void> | null = null;

const shutdown = (signal: string): Promise<void> => {
  if (shutdownPromise) {
    return shutdownPromise;
  }

  shutdownPromise = (async () => {
    logger.info({ signal }, "Backend shutdown started");

    try {
      // 1. Stop accepting new HTTP requests
      if (server?.listening) {
        logger.info("Closing HTTP server...");

        await new Promise<void>((resolve, reject) => {
          server!.close((error) => {
            if (error) {
              reject(error);
            } else {
              resolve();
            }
          });
        });

        logger.info("HTTP server closed successfully");
      }

      // 2. Close BullMQ worker
      await closePRReviewWorker();
      logger.info("BullMQ worker shutdown completed");

      // 3. Close BullMQ queue
      await prReviewQueue.close();
      logger.info("BullMQ queue closed successfully");

      // 4. Close Redis
      await redisConnection.quit();
      logger.info("Redis connection closed successfully");

      // 5. Disconnect MongoDB
      await mongoose.disconnect();
      logger.info("MongoDB connection closed successfully");

      logger.info("Backend shutdown completed successfully");
    } catch (error) {
      logger.error({ error }, "Backend shutdown failed");
      process.exitCode = 1;
    }
  })();

  return shutdownPromise;
};

async function startServer(): Promise<void> {
  try {
    // Connect MongoDB
    await connectDB();

    // Start PR review worker
    startPRReviewWorker();

    // Start Express server
    server = app.listen(PORT, () => {
      logger.info(
        { port: PORT },
        "AI PR Reviewer Backend started successfully"
      );
    });

    // Graceful shutdown handlers
    process.once("SIGINT", () => {
      void shutdown("SIGINT");
    });

    process.once("SIGTERM", () => {
      void shutdown("SIGTERM");
    });
  } catch (error) {
    logger.fatal({ error }, "Failed to start backend");
    process.exitCode = 1;
  }
}

void startServer();
