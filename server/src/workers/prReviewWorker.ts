
import { Worker } from "bullmq";
import "../config/env.js";
import mongoose from "mongoose";

import redisConnection from "../config/redis.js";
import connectDB from "../config/db.js";
import logger from "../config/logger.js";

import type { PRReviewJobData } from "../queues/prReviewQueue.js";
import { processPullRequest } from "../services/prProcessingService.js";

const startWorker = async () => {
  try {
    await connectDB();

    logger.info("Worker MongoDB connected successfully.");

    const worker = new Worker<PRReviewJobData>(
      "pr-review",
      async (job) => {
        logger.info(
          {
            jobId: job.id,
            owner: job.data.owner,
            repo: job.data.repo,
            pullNumber: job.data.pullNumber,
            headSha: job.data.headSha,
            action: job.data.action,
          },
          "Processing PR review job"
        );

        const result = await processPullRequest({
          installationId: job.data.installationId,
          owner: job.data.owner,
          repo: job.data.repo,
          pullNumber: job.data.pullNumber,
        });

        logger.info(
          {
            jobId: job.id,
            repository: result.repository,
            totalFiles: result.totalFiles,
            skipped: "skipped" in result ? result.skipped : false,
          },
          "PR processing completed"
        );

        return result;
      },
      {
        connection: redisConnection,
        concurrency: 2,
      }
    );

    worker.on("completed", (job) => {
      logger.info(
        { jobId: job.id },
        "Job completed successfully"
      );
    });

    worker.on("failed", (job, error) => {
      logger.error(
        {
          jobId: job?.id,
          error: error.message,
        },
        "Job failed"
      );
    });

    worker.on("error", (error) => {
      logger.error({ error }, "Worker error");
    });

    let shutdownPromise: Promise<void> | null = null;

    const shutdown = (signal: string): Promise<void> => {
      if (shutdownPromise) {
        return shutdownPromise;
      }

      shutdownPromise = (async () => {
        logger.info({ signal }, "Worker shutdown started");

        try {
          await worker.close();
          logger.info("BullMQ worker closed successfully");

          await redisConnection.quit();
          logger.info("Redis connection closed successfully");

          await mongoose.disconnect();
          logger.info("MongoDB connection closed successfully");

          logger.info("Worker shutdown completed successfully");
        } catch (error) {
          logger.error({ error }, "Worker shutdown failed");
          process.exitCode = 1;
        }
      })();

      return shutdownPromise;
    };

   process.once("SIGINT", () => {
process.once("SIGINT", () => {
  void shutdown("SIGINT");
});
  shutdown("SIGINT")
    .then(() => console.log("Shutdown function finished"))
    .catch((error) => console.error("Shutdown error:", error));
});

    process.once("SIGTERM", () => {
      console.log("SIGTERM received");
      void shutdown("SIGTERM");
    });

    logger.info("PR Review Worker is running!");
  } catch (error) {
    logger.fatal(
      { error },
      "Failed to start PR Review Worker"
    );

    process.exitCode = 1;
  }
};

void startWorker();
