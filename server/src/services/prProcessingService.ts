
import mongoose from "mongoose";
import { randomUUID } from "crypto";

import {
  getPullRequestFiles,
  getPullRequestDetails,
} from "./githubServices.js";

import { runMultiAgentReview } from "../agents/reviewGraph.js";
import { postGitHubReview } from "./githubReviewService.js";
import PRReview from "../models/PRReview.js";
import logger from "../config/logger.js";

interface ProcessPRParams {
  installationId: number;
  owner: string;
  repo: string;
  pullNumber: number;
}

const LEASE_DURATION_MS = 10 * 60 * 1000;
const HEARTBEAT_INTERVAL_MS = 60 * 1000;

const renewProcessingLease = async (
  repository: string,
  pullNumber: number,
  commitId: string,
  claimToken: string
) => {
  const result = await PRReview.updateOne(
    {
      repository,
      pullNumber,
      commitId,
      status: "processing",
      claimToken,
    },
    {
      $set: {
        processingStartedAt: new Date(),
      },
    }
  );

  if (result.modifiedCount === 0) {
    throw new Error(
      "Processing lease lost. Another worker may own this review."
    );
  }
};

export const processPullRequest = async (
  params: ProcessPRParams
) => {
  const { installationId, owner, repo, pullNumber } = params;

  const repository = `${owner}/${repo}`;

  logger.info(
    { repository, pullNumber },
    "Fetching pull request details"
  );

  const prDetails = await getPullRequestDetails(
    installationId,
    owner,
    repo,
    pullNumber
  );

  if (prDetails.state !== "open" || prDetails.merged) {
    logger.info(
      { repository, pullNumber },
      "Skipping review: Pull request is not open"
    );

    return {
      repository,
      pullNumber,
      totalFiles: 0,
      files: [],
      reviews: [],
    };
  }

  const claimToken = randomUUID();

  const staleBefore = new Date(
    Date.now() - LEASE_DURATION_MS
  );

  // Atomically claim failed or stale reviews.
  const reviewRecord = await PRReview.findOneAndUpdate(
    {
      repository,
      pullNumber,
      commitId: prDetails.commitId,
      $or: [
        { status: "failed" },
        {
          status: "processing",
          processingStartedAt: { $lt: staleBefore },
        },
      ],
    },
    {
      $set: {
        status: "processing",
        processingStartedAt: new Date(),
        claimToken,
      },
      $unset: {
        reviewId: 1,
      },
    },
    {
      returnDocument: "after",
    }
  );

  // Create a new record if no existing record can be claimed.
  if (!reviewRecord) {
    try {
      await PRReview.create({
        repository,
        pullNumber,
        commitId: prDetails.commitId,
        status: "processing",
        processingStartedAt: new Date(),
        claimToken,
      });
    } catch (error) {
      if (
        error instanceof mongoose.mongo.MongoServerError &&
        error.code === 11000
      ) {
        logger.info(
          {
            repository,
            pullNumber,
            commitId: prDetails.commitId,
          },
          "PR review already claimed or completed"
        );

        return {
          repository,
          pullNumber,
          skipped: true,
          message:
            "This commit is already being reviewed or was reviewed.",
        };
      }

      throw error;
    }
  }

  logger.info(
    { repository, pullNumber, commitId: prDetails.commitId },
    "PR review successfully claimed"
  );

  let leaseLost = false;
  let heartbeatRunning = false;

  const heartbeat = setInterval(async () => {
    if (heartbeatRunning || leaseLost) {
      return;
    }

    heartbeatRunning = true;

    try {
      await renewProcessingLease(
        repository,
        pullNumber,
        prDetails.commitId,
        claimToken
      );
    } catch (error) {
      leaseLost = true;

      logger.error(
        { repository, pullNumber, error },
        "Failed to renew processing lease"
      );
    } finally {
      heartbeatRunning = false;
    }
  }, HEARTBEAT_INTERVAL_MS);

  try {
    // Fetch changed files.
    logger.info(
      { repository, pullNumber },
      "Fetching pull request files"
    );

    const files = await getPullRequestFiles(
      installationId,
      owner,
      repo,
      pullNumber
    );

    const processedFiles = files.map((file) => ({
      filename: file.filename,
      status: file.status,
      additions: file.additions,
      deletions: file.deletions,
      changes: file.changes,
      patch: file.patch ?? null,
    }));

    logger.info(
      {
        repository,
        pullNumber,
        totalFiles: processedFiles.length,
      },
      "PR files fetched"
    );

    // Analyze available code diffs.
    const reviewFiles = [];

    for (const file of processedFiles) {
      if (file.patch === null) {
        logger.info(
          { repository, filename: file.filename },
          "Skipping file without patch"
        );
        continue;
      }

      if (leaseLost) {
        throw new Error("Processing lease was lost.");
      }

      logger.info(
        { repository, filename: file.filename },
        "Reviewing file"
      );

      const review = await runMultiAgentReview({
        filename: file.filename,
        patch: file.patch,
      });

      if (leaseLost) {
        throw new Error("Processing lease was lost.");
      }

      logger.info(
        {
          repository,
          filename: file.filename,
          totalFindings: review.findings.length,
        },
        "AI file review completed"
      );

      reviewFiles.push({
        filename: file.filename,
        patch: file.patch,
        review,
      });
    }

    if (leaseLost) {
      throw new Error("Processing lease was lost.");
    }

    // Verify that this worker still owns the processing claim.
    const currentClaim = await PRReview.exists({
      repository,
      pullNumber,
      commitId: prDetails.commitId,
      status: "processing",
      claimToken,
    });

    if (!currentClaim || leaseLost) {
      throw new Error(
        "Processing claim lost. Skipping GitHub review."
      );
    }

    // Verify that the PR still points to the same commit.
    const latestPRDetails = await getPullRequestDetails(
      installationId,
      owner,
      repo,
      pullNumber
    );

    if (
      latestPRDetails.state !== "open" ||
      latestPRDetails.merged ||
      latestPRDetails.commitId !== prDetails.commitId
    ) {
      throw new Error(
        "Pull request changed during review. Skipping GitHub review."
      );
    }

    if (leaseLost) {
      throw new Error("Processing lease was lost.");
    }

    // Post one consolidated GitHub review.
    const postingResult = await postGitHubReview({
      installationId,
      owner,
      repo,
      pullNumber,
      commitId: prDetails.commitId,
      files: reviewFiles,
    });

    logger.info(
      {
        repository,
        pullNumber,
        reviewId: postingResult.reviewId,
        totalFindings: postingResult.totalFindings,
        commentsPosted: postingResult.commentsPosted,
      },
      "GitHub review posting completed"
    );

    if (!postingResult.posted) {
      throw new Error("GitHub review was not posted.");
    }

    if (leaseLost) {
      throw new Error("Processing lease was lost.");
    }

    // Complete only if this worker still owns the claim.
    const completionResult = await PRReview.updateOne(
      {
        repository,
        pullNumber,
        commitId: prDetails.commitId,
        status: "processing",
        claimToken,
      },
      {
        $set: {
          status: "completed",
          reviewId: postingResult.reviewId,
        },
      }
    );

    if (completionResult.modifiedCount === 0) {
      throw new Error(
        "Review claim was lost. Another worker may own this review."
      );
    }

    logger.info(
      {
        repository,
        pullNumber,
        reviewId: postingResult.reviewId,
      },
      "Review record updated in MongoDB"
    );

    logger.info(
      { repository, pullNumber },
      "AI code review completed"
    );

    return {
      repository,
      pullNumber,
      totalFiles: processedFiles.length,
      files: processedFiles,
      reviews: reviewFiles.map(({ filename, review }) => ({
        filename,
        review,
      })),
      postingResult,
    };
  } catch (error) {
    // Only the current owner can mark the record as failed.
    try {
      await PRReview.updateOne(
        {
          repository,
          pullNumber,
          commitId: prDetails.commitId,
          status: "processing",
          claimToken,
        },
        {
          $set: {
            status: "failed",
          },
        }
      );
    } catch (dbError) {
      logger.error(
        { repository, pullNumber, error: dbError },
        "Failed to update PR review failure status"
      );
    }

    logger.error(
      { repository, pullNumber, error },
      "PR review processing failed"
    );

    throw error;
  } finally {
    clearInterval(heartbeat);
  }
};
