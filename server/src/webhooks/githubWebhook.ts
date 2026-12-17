
import { Webhooks } from "@octokit/webhooks";
import dotenv from "dotenv";

import { prReviewQueue } from "../queues/prReviewQueue.js";
import logger from "../config/logger.js";

dotenv.config();

const webhookSecret = process.env.GITHUB_WEBHOOK_SECRET;

if (!webhookSecret) {
  throw new Error("GITHUB_WEBHOOK_SECRET is missing");
}

const webhooks = new Webhooks({
  secret: webhookSecret,
});

type PRPayload = {
  installation?: {
    id: number;
  } | null;
  repository: {
    owner: {
      login: string;
    };
    name: string;
  };
  pull_request: {
    number: number;
    head: {
      sha: string;
    };
  };
};

type PRAction = "opened" | "synchronize" | "reopened";

const enqueuePullRequest = async (
  payload: PRPayload,
  action: PRAction
): Promise<void> => {
  const installationId = payload.installation?.id;

  if (!installationId) {
    logger.error(
      "Installation ID missing from webhook payload"
    );
    return;
  }

  const owner = payload.repository.owner.login;
  const repo = payload.repository.name;
  const pullNumber = payload.pull_request.number;
  const headSha = payload.pull_request.head.sha;

  const jobId = `${owner}_${repo}_pr_${pullNumber}_${headSha}`;

  try {
    // Check whether this job already exists.
    const existingJob = await prReviewQueue.getJob(jobId);

    if (existingJob) {
      logger.info(
        {
          jobId,
          owner,
          repo,
          pullNumber,
          headSha,
          action,
        },
        "Duplicate webhook detected. Existing job retained."
      );
      return;
    }

    // Add a new review job.
    const job = await prReviewQueue.add(
      "review-pull-request",
      {
        installationId,
        owner,
        repo,
        pullNumber,
        headSha,
        action,
      },
      {
        jobId,
      }
    );

    logger.info(
      {
        jobId: job.id,
        owner,
        repo,
        pullNumber,
        headSha,
        action,
      },
      "PR review job added to queue"
    );
  } catch (error) {
    logger.error(
      {
        jobId,
        owner,
        repo,
        pullNumber,
        error,
      },
      "Failed to enqueue PR review job"
    );

    throw error;
  }
};

webhooks.on("pull_request.opened", async ({ payload }) => {
  await enqueuePullRequest(payload, "opened");
});

webhooks.on("pull_request.synchronize", async ({ payload }) => {
  await enqueuePullRequest(payload, "synchronize");
});

webhooks.on("pull_request.reopened", async ({ payload }) => {
  await enqueuePullRequest(payload, "reopened");
});

export default webhooks;
