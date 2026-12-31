
import { Worker } from "bullmq";
import type { PRReviewJobData } from "../queues/prReviewQueue.js";

import redisConnection from "../config/redis.js";
import logger from "../config/logger.js";
import { processPullRequest } from "../services/prProcessingService.js";

let worker: Worker<PRReviewJobData> | null = null;

export function startPRReviewWorker(): void {
  if (worker) {
    logger.info("PR Review Worker is already running.");
    return;
  }

  worker = new Worker<PRReviewJobData>(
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
    logger.info({ jobId: job.id }, "Job completed successfully");
  });

  worker.on("failed", (job, error) => {
    logger.error(
      { jobId: job?.id, error: error.message },
      "Job failed"
    );
  });

  worker.on("error", (error) => {
    logger.error({ error }, "Worker error");
  });

  logger.info("PR Review Worker is running!");
}

export async function closePRReviewWorker(): Promise<void> {
  if (!worker) return;

  await worker.close();
  worker = null;

  logger.info("PR Review Worker closed successfully");
}
