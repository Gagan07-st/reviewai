import redisConnection from "./config/redis.js";
import { prReviewQueue } from "./queues/prReviewQueue.js";
import "dotenv/config";
import type { Server } from "node:http";
import mongoose from "mongoose";

import connectDB from "./config/db.js";
import logger from "./config/logger.js";
import "./config/env.js";

import app from "./app.js";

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
      if (server?.listening) {
        logger.info("Closing HTTP server...");

        await new Promise<void>((resolve, reject) => {
          server!.close((error) => {
            if (error) reject(error);
            else resolve();
          });
        });

        logger.info("HTTP server closed successfully");
      } else {
        logger.info("HTTP server is already closed");
      }

    await prReviewQueue.close();
logger.info("BullMQ queue closed successfully");

await redisConnection.quit();
logger.info("Redis connection closed successfully");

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
    await connectDB();

    server = app.listen(PORT, () => {
      logger.info(
        { port: PORT },
        "AI PR Reviewer Backend started successfully"
      );
    });

    process.once("SIGINT", () => {
      void shutdown("SIGINT");
    });

    process.once("SIGTERM", () => {
      void shutdown("SIGTERM");
    });
  } catch (error) {
    logger.fatal({ error }, "Failed to start server");
    process.exitCode = 1;
  }
}

void startServer();
