
import { Queue } from "bullmq";
import redisConnection from "../config/redis.js";

export interface PRReviewJobData {
  installationId: number;
  owner: string;
  repo: string;
  pullNumber: number;
  headSha: string;
  action: "opened" | "synchronize" | "reopened";
}

export const prReviewQueue = new Queue<PRReviewJobData>(
  "pr-review",
  {
    connection: redisConnection,

    defaultJobOptions: {
      attempts: 3,

      backoff: {
        type: "exponential",
        delay: 2000,
      },

      removeOnComplete: {
        count: 1000,
      },

      removeOnFail: {
        count: 5000,
      },
    },
  }
);
