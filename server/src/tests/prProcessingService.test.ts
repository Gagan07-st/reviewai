
import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";

import mongoose from "mongoose";
import logger from "../config/logger.js";

// Mock GitHub services
vi.mock("../services/githubServices.js", () => ({
  getPullRequestDetails: vi.fn(),
  getPullRequestFiles: vi.fn(),
}));

// Mock AI review graph
vi.mock("../agents/reviewGraph.js", () => ({
  runMultiAgentReview: vi.fn(),
}));

// Mock GitHub review service
vi.mock("../services/githubReviewService.js", () => ({
  postGitHubReview: vi.fn(),
}));

// Mock PRReview model
vi.mock("../models/PRReview.js", () => ({
  default: {
    findOneAndUpdate: vi.fn(),
    create: vi.fn(),
    exists: vi.fn(),
    updateOne: vi.fn(),
  },
}));

// Mock logger
vi.mock("../config/logger.js", () => ({
  default: {
    info: vi.fn(),
    error: vi.fn(),
  },
}));

import {
  getPullRequestDetails,
  getPullRequestFiles,
} from "../services/githubServices.js";

import { runMultiAgentReview } from "../agents/reviewGraph.js";
import { postGitHubReview } from "../services/githubReviewService.js";
import PRReview from "../models/PRReview.js";
import { processPullRequest } from "../services/prProcessingService.js";

describe("PR Processing Service", () => {
  const params = {
    installationId: 123,
    owner: "test-owner",
    repo: "test-repo",
    pullNumber: 10,
  };

  const prDetails = {
    state: "open",
    merged: false,
    commitId: "abc123",
  };

  const files = [
    {
      filename: "src/app.ts",
      status: "modified",
      additions: 5,
      deletions: 2,
      changes: 7,
      patch: "@@ -1,2 +1,5 @@",
    },
  ];

  const review = {
    findings: [],
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // Test 1: Skip closed PR
  it("should skip a closed pull request", async () => {
    vi.mocked(getPullRequestDetails).mockResolvedValueOnce({
      ...prDetails,
      state: "closed",
    } as any);

    const result = await processPullRequest(params);

    expect(result.totalFiles).toBe(0);
    expect(getPullRequestFiles).not.toHaveBeenCalled();
    expect(PRReview.create).not.toHaveBeenCalled();
  });

  // Test 2: Skip merged PR
  it("should skip a merged pull request", async () => {
    vi.mocked(getPullRequestDetails).mockResolvedValueOnce({
      ...prDetails,
      merged: true,
    } as any);

    const result = await processPullRequest(params);

    expect(result.totalFiles).toBe(0);
    expect(getPullRequestFiles).not.toHaveBeenCalled();
  });

  // Test 3: Skip duplicate review
  it("should skip when the PR review is already claimed", async () => {
    vi.mocked(getPullRequestDetails).mockResolvedValueOnce(
      prDetails as any
    );

    vi.mocked(PRReview.findOneAndUpdate).mockResolvedValueOnce(
      null as any
    );

    const duplicateError = Object.assign(
      new mongoose.mongo.MongoServerError({
        message: "Duplicate key error",
      }),
      { code: 11000 }
    );

    vi.mocked(PRReview.create).mockRejectedValueOnce(
      duplicateError
    );

    const result = await processPullRequest(params);

    expect(result.skipped).toBe(true);
    expect(getPullRequestFiles).not.toHaveBeenCalled();
  });

  // Test 4: Successful PR review
  it("should successfully process and post a PR review", async () => {
    vi.mocked(getPullRequestDetails)
      .mockResolvedValueOnce(prDetails as any)
      .mockResolvedValueOnce(prDetails as any);

    vi.mocked(PRReview.findOneAndUpdate).mockResolvedValueOnce(
      null as any
    );

    vi.mocked(PRReview.create).mockResolvedValueOnce({} as any);

    vi.mocked(getPullRequestFiles).mockResolvedValueOnce(
      files as any
    );

    vi.mocked(runMultiAgentReview).mockResolvedValueOnce(
      review as any
    );

    vi.mocked(PRReview.exists).mockResolvedValueOnce(
      { _id: "review-record" } as any
    );

    vi.mocked(postGitHubReview).mockResolvedValueOnce({
      posted: true,
      reviewId: 456,
      totalFindings: 0,
      commentsPosted: 0,
    } as any);

    vi.mocked(PRReview.updateOne).mockResolvedValueOnce({
      modifiedCount: 1,
    } as any);

    const result = await processPullRequest(params);

    expect(result.repository).toBe("test-owner/test-repo");
    expect(result.pullNumber).toBe(10);
    expect(result.totalFiles).toBe(1);

    expect(runMultiAgentReview).toHaveBeenCalledOnce();
    expect(postGitHubReview).toHaveBeenCalledOnce();

    expect(PRReview.updateOne).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "processing",
        claimToken: expect.any(String),
      }),
      expect.objectContaining({
        $set: expect.objectContaining({
          status: "completed",
          reviewId: 456,
        }),
      })
    );
  });

  // Test 5: Skip files without patches
  it("should skip files without patches", async () => {
    vi.mocked(getPullRequestDetails)
      .mockResolvedValueOnce(prDetails as any)
      .mockResolvedValueOnce(prDetails as any);

    vi.mocked(PRReview.findOneAndUpdate).mockResolvedValueOnce(
      null as any
    );

    vi.mocked(PRReview.create).mockResolvedValueOnce({} as any);

    vi.mocked(getPullRequestFiles).mockResolvedValueOnce([
      {
        filename: "image.png",
        status: "added",
        additions: 0,
        deletions: 0,
        changes: 0,
        patch: undefined,
      },
    ] as any);

    vi.mocked(PRReview.exists).mockResolvedValueOnce(
      { _id: "review-record" } as any
    );

    vi.mocked(postGitHubReview).mockResolvedValueOnce({
      posted: true,
      reviewId: 457,
      totalFindings: 0,
      commentsPosted: 0,
    } as any);

    vi.mocked(PRReview.updateOne).mockResolvedValueOnce({
      modifiedCount: 1,
    } as any);

    const result = await processPullRequest(params);

    expect(result.totalFiles).toBe(1);
    expect(runMultiAgentReview).not.toHaveBeenCalled();
    expect(postGitHubReview).toHaveBeenCalledOnce();
  });

  // Test 6: AI review failure
  it("should mark the review as failed when AI analysis fails", async () => {
    vi.mocked(getPullRequestDetails).mockResolvedValueOnce(
      prDetails as any
    );

    vi.mocked(PRReview.findOneAndUpdate).mockResolvedValueOnce(
      null as any
    );

    vi.mocked(PRReview.create).mockResolvedValueOnce({} as any);

    vi.mocked(getPullRequestFiles).mockResolvedValueOnce(
      files as any
    );

    vi.mocked(runMultiAgentReview).mockRejectedValueOnce(
      new Error("AI review failed")
    );

    vi.mocked(PRReview.updateOne).mockResolvedValueOnce({
      modifiedCount: 1,
    } as any);

    await expect(
      processPullRequest(params)
    ).rejects.toThrow("AI review failed");

    expect(PRReview.updateOne).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "processing",
        claimToken: expect.any(String),
      }),
      {
        $set: {
          status: "failed",
        },
      }
    );
  });

  // Test 7: PR commit changes
  it("should not post a review when the PR commit changes", async () => {
    vi.mocked(getPullRequestDetails)
      .mockResolvedValueOnce(prDetails as any)
      .mockResolvedValueOnce({
        ...prDetails,
        commitId: "new-commit",
      } as any);

    vi.mocked(PRReview.findOneAndUpdate).mockResolvedValueOnce(
      null as any
    );

    vi.mocked(PRReview.create).mockResolvedValueOnce({} as any);

    vi.mocked(getPullRequestFiles).mockResolvedValueOnce(
      files as any
    );

    vi.mocked(runMultiAgentReview).mockResolvedValueOnce(
      review as any
    );

    vi.mocked(PRReview.exists).mockResolvedValueOnce(
      { _id: "review-record" } as any
    );

    vi.mocked(PRReview.updateOne).mockResolvedValueOnce({
      modifiedCount: 1,
    } as any);

    await expect(
      processPullRequest(params)
    ).rejects.toThrow("Pull request changed during review");

    expect(postGitHubReview).not.toHaveBeenCalled();
  });

  // Test 8: GitHub review not posted
  it("should mark review as failed when GitHub review is not posted", async () => {
    vi.mocked(getPullRequestDetails)
      .mockResolvedValueOnce(prDetails as any)
      .mockResolvedValueOnce(prDetails as any);

    vi.mocked(PRReview.findOneAndUpdate).mockResolvedValueOnce(
      null as any
    );

    vi.mocked(PRReview.create).mockResolvedValueOnce({} as any);

    vi.mocked(getPullRequestFiles).mockResolvedValueOnce(
      files as any
    );

    vi.mocked(runMultiAgentReview).mockResolvedValueOnce(
      review as any
    );

    vi.mocked(PRReview.exists).mockResolvedValueOnce(
      { _id: "review-record" } as any
    );

    vi.mocked(postGitHubReview).mockResolvedValueOnce({
      posted: false,
      reviewId: undefined,
      totalFindings: 0,
      commentsPosted: 0,
    } as any);

    vi.mocked(PRReview.updateOne).mockResolvedValueOnce({
      modifiedCount: 1,
    } as any);

    await expect(
      processPullRequest(params)
    ).rejects.toThrow("GitHub review was not posted");

    expect(PRReview.updateOne).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "processing",
        claimToken: expect.any(String),
      }),
      {
        $set: {
          status: "failed",
        },
      }
    );
  });

  // Test 9: GitHub files fetch failure
  it("should mark review as failed when fetching PR files fails", async () => {
    vi.mocked(getPullRequestDetails).mockResolvedValueOnce(
      prDetails as any
    );

    vi.mocked(PRReview.findOneAndUpdate).mockResolvedValueOnce(
      null as any
    );

    vi.mocked(PRReview.create).mockResolvedValueOnce({} as any);

    vi.mocked(getPullRequestFiles).mockRejectedValueOnce(
      new Error("GitHub API unavailable")
    );

    vi.mocked(PRReview.updateOne).mockResolvedValueOnce({
      modifiedCount: 1,
    } as any);

    await expect(
      processPullRequest(params)
    ).rejects.toThrow("GitHub API unavailable");

    expect(PRReview.updateOne).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "processing",
        claimToken: expect.any(String),
      }),
      {
        $set: {
          status: "failed",
        },
      }
    );

    expect(postGitHubReview).not.toHaveBeenCalled();
  });

  // Test 10: Processing claim lost
  it("should not post review when processing claim is lost", async () => {
    vi.mocked(getPullRequestDetails).mockResolvedValueOnce(
      prDetails as any
    );

    vi.mocked(PRReview.findOneAndUpdate).mockResolvedValueOnce(
      null as any
    );

    vi.mocked(PRReview.create).mockResolvedValueOnce({} as any);

    vi.mocked(getPullRequestFiles).mockResolvedValueOnce(
      files as any
    );

    vi.mocked(runMultiAgentReview).mockResolvedValueOnce(
      review as any
    );

    vi.mocked(PRReview.exists).mockResolvedValueOnce(
      null as any
    );

    vi.mocked(PRReview.updateOne).mockResolvedValueOnce({
      modifiedCount: 1,
    } as any);

    await expect(
      processPullRequest(params)
    ).rejects.toThrow("Processing claim lost");

    expect(postGitHubReview).not.toHaveBeenCalled();
  });

  // Test 11: PR closed during processing
  it("should not post review if PR is closed during processing", async () => {
    vi.mocked(getPullRequestDetails)
      .mockResolvedValueOnce(prDetails as any)
      .mockResolvedValueOnce({
        ...prDetails,
        state: "closed",
      } as any);

    vi.mocked(PRReview.findOneAndUpdate).mockResolvedValueOnce(
      null as any
    );

    vi.mocked(PRReview.create).mockResolvedValueOnce({} as any);

    vi.mocked(getPullRequestFiles).mockResolvedValueOnce(
      files as any
    );

    vi.mocked(runMultiAgentReview).mockResolvedValueOnce(
      review as any
    );

    vi.mocked(PRReview.exists).mockResolvedValueOnce({
      _id: "review-123",
    } as any);

    vi.mocked(PRReview.updateOne).mockResolvedValueOnce({
      modifiedCount: 1,
    } as any);

    await expect(
      processPullRequest(params)
    ).rejects.toThrow(
      "Pull request changed during review"
    );

    expect(postGitHubReview).not.toHaveBeenCalled();
  });

  // Test 12: PR merged during processing
  it("should not post review if PR is merged during processing", async () => {
    vi.mocked(getPullRequestDetails)
      .mockResolvedValueOnce(prDetails as any)
      .mockResolvedValueOnce({
        ...prDetails,
        merged: true,
      } as any);

    vi.mocked(PRReview.findOneAndUpdate).mockResolvedValueOnce(
      null as any
    );

    vi.mocked(PRReview.create).mockResolvedValueOnce({} as any);

    vi.mocked(getPullRequestFiles).mockResolvedValueOnce(
      files as any
    );

    vi.mocked(runMultiAgentReview).mockResolvedValueOnce(
      review as any
    );

    vi.mocked(PRReview.exists).mockResolvedValueOnce({
      _id: "review-123",
    } as any);

    vi.mocked(PRReview.updateOne).mockResolvedValueOnce({
      modifiedCount: 1,
    } as any);

    await expect(
      processPullRequest(params)
    ).rejects.toThrow(
      "Pull request changed during review"
    );

    expect(postGitHubReview).not.toHaveBeenCalled();
  });

  // Test 13: Database create failure
  it("should throw when creating PR review record fails", async () => {
    vi.mocked(getPullRequestDetails).mockResolvedValueOnce(
      prDetails as any
    );

    vi.mocked(PRReview.findOneAndUpdate).mockResolvedValueOnce(
      null as any
    );

    vi.mocked(PRReview.create).mockRejectedValueOnce(
      new Error("Database connection failed")
    );

    await expect(
      processPullRequest(params)
    ).rejects.toThrow("Database connection failed");

    expect(getPullRequestFiles).not.toHaveBeenCalled();
    expect(runMultiAgentReview).not.toHaveBeenCalled();
    expect(postGitHubReview).not.toHaveBeenCalled();
  });

  // Test 14: Claim lost during completion
  it("should fail when review claim is lost during completion", async () => {
    vi.mocked(getPullRequestDetails)
      .mockResolvedValueOnce(prDetails as any)
      .mockResolvedValueOnce(prDetails as any);

    vi.mocked(PRReview.findOneAndUpdate).mockResolvedValueOnce(
      null as any
    );

    vi.mocked(PRReview.create).mockResolvedValueOnce({} as any);

    vi.mocked(getPullRequestFiles).mockResolvedValueOnce(
      files as any
    );

    vi.mocked(runMultiAgentReview).mockResolvedValueOnce(
      review as any
    );

    vi.mocked(PRReview.exists).mockResolvedValueOnce({
      _id: "review-123",
    } as any);

    vi.mocked(postGitHubReview).mockResolvedValueOnce({
      posted: true,
      reviewId: 123,
      totalFindings: 0,
      commentsPosted: 0,
    } as any);

    vi.mocked(PRReview.updateOne)
      .mockResolvedValueOnce({
        modifiedCount: 0,
      } as any)
      .mockResolvedValueOnce({
        modifiedCount: 1,
      } as any);

    await expect(
      processPullRequest(params)
    ).rejects.toThrow(
      "Review claim was lost. Another worker may own this review."
    );

    expect(postGitHubReview).toHaveBeenCalledOnce();
    expect(PRReview.updateOne).toHaveBeenCalledTimes(2);
  });

  // Test 15: Failure status update itself fails
  it("should log error when failure status update fails", async () => {
    const processingError = new Error("AI review failed");
    const databaseError = new Error("Database update failed");

    vi.mocked(getPullRequestDetails).mockResolvedValueOnce(
      prDetails as any
    );

    vi.mocked(PRReview.findOneAndUpdate).mockResolvedValueOnce(
      null as any
    );

    vi.mocked(PRReview.create).mockResolvedValueOnce({} as any);

    vi.mocked(getPullRequestFiles).mockResolvedValueOnce(
      files as any
    );

    vi.mocked(runMultiAgentReview).mockRejectedValueOnce(
      processingError
    );

    vi.mocked(PRReview.updateOne).mockRejectedValueOnce(
      databaseError
    );

    await expect(
      processPullRequest(params)
    ).rejects.toThrow("AI review failed");

    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({
        error: databaseError,
      }),
      "Failed to update PR review failure status"
    );
  });

  // Test 16: GitHub review returns posted false
  it("should fail when GitHub review returns posted false", async () => {
    vi.mocked(getPullRequestDetails)
      .mockResolvedValueOnce(prDetails as any)
      .mockResolvedValueOnce(prDetails as any);

    vi.mocked(PRReview.findOneAndUpdate).mockResolvedValueOnce(
      null as any
    );

    vi.mocked(PRReview.create).mockResolvedValueOnce({} as any);

    vi.mocked(getPullRequestFiles).mockResolvedValueOnce(
      files as any
    );

    vi.mocked(runMultiAgentReview).mockResolvedValueOnce(
      review as any
    );

    vi.mocked(PRReview.exists).mockResolvedValueOnce({
      _id: "review-123",
    } as any);

    vi.mocked(postGitHubReview).mockResolvedValueOnce({
      posted: false,
      reviewId: null,
      totalFindings: 0,
      commentsPosted: 0,
    } as any);

    vi.mocked(PRReview.updateOne).mockResolvedValueOnce({
      modifiedCount: 1,
    } as any);

    await expect(
      processPullRequest(params)
    ).rejects.toThrow("GitHub review was not posted.");

    expect(PRReview.updateOne).toHaveBeenCalledTimes(1);
  });

  // Test 17: Claim lost before posting
  it("should not post review when lease is lost before posting", async () => {
    vi.mocked(getPullRequestDetails).mockResolvedValueOnce(
      prDetails as any
    );

    vi.mocked(PRReview.findOneAndUpdate).mockResolvedValueOnce(
      null as any
    );

    vi.mocked(PRReview.create).mockResolvedValueOnce({} as any);

    vi.mocked(getPullRequestFiles).mockResolvedValueOnce(
      files as any
    );

    vi.mocked(runMultiAgentReview).mockResolvedValueOnce(
      review as any
    );

    vi.mocked(PRReview.exists).mockResolvedValueOnce(
      null as any
    );

    vi.mocked(PRReview.updateOne).mockResolvedValueOnce({
      modifiedCount: 1,
    } as any);

    await expect(
      processPullRequest(params)
    ).rejects.toThrow("Processing claim lost");

    expect(postGitHubReview).not.toHaveBeenCalled();
  });

  // Test 18: Heartbeat renewal fails
  it("should log an error when heartbeat renewal fails", async () => {
    vi.useFakeTimers();

    let releaseFiles!: (value: any[]) => void;
    let notifyFilesRequested!: () => void;

    const pendingFiles = new Promise<any[]>((resolve) => {
      releaseFiles = resolve;
    });

    const filesRequested = new Promise<void>((resolve) => {
      notifyFilesRequested = resolve;
    });

    vi.mocked(getPullRequestDetails).mockResolvedValue(
      prDetails as any
    );

    vi.mocked(PRReview.findOneAndUpdate).mockResolvedValue(
      null as any
    );

    vi.mocked(PRReview.create).mockResolvedValue({} as any);

    vi.mocked(getPullRequestFiles).mockImplementationOnce(() => {
      notifyFilesRequested();
      return pendingFiles as any;
    });

    vi.mocked(PRReview.updateOne)
      .mockResolvedValueOnce({
        modifiedCount: 0,
      } as any)
      .mockResolvedValueOnce({
        modifiedCount: 1,
      } as any);

    const promise = processPullRequest(params);

    // Wait until the heartbeat interval has been created
    // and the service has started fetching files.
    await filesRequested;

    // Trigger the heartbeat.
    await vi.advanceTimersByTimeAsync(60_000);

    // Allow processing to continue after lease loss.
    releaseFiles([]);

    await expect(promise).rejects.toThrow(
      "Processing lease was lost."
    );

    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({
        repository: "test-owner/test-repo",
        pullNumber: 10,
      }),
      "Failed to renew processing lease"
    );

    expect(PRReview.updateOne).toHaveBeenCalledTimes(2);
    expect(postGitHubReview).not.toHaveBeenCalled();
  });

  // Test 19: Lease lost while AI review is running
  it("should stop processing when lease is lost during AI review", async () => {
    vi.useFakeTimers();

    let resolveAIReview!: (value: any) => void;
    let notifyAIReviewStarted!: () => void;

    const pendingAIReview = new Promise<any>((resolve) => {
      resolveAIReview = resolve;
    });

    const aiReviewStarted = new Promise<void>((resolve) => {
      notifyAIReviewStarted = resolve;
    });

    vi.mocked(getPullRequestDetails).mockResolvedValueOnce(
      prDetails as any
    );

    vi.mocked(PRReview.findOneAndUpdate).mockResolvedValueOnce(
      null as any
    );

    vi.mocked(PRReview.create).mockResolvedValueOnce({} as any);

    vi.mocked(getPullRequestFiles).mockResolvedValueOnce(
      files as any
    );

    vi.mocked(runMultiAgentReview).mockImplementationOnce(() => {
      notifyAIReviewStarted();
      return pendingAIReview as any;
    });

    vi.mocked(PRReview.updateOne)
      .mockResolvedValueOnce({
        modifiedCount: 0,
      } as any)
      .mockResolvedValueOnce({
        modifiedCount: 1,
      } as any);

    const promise = processPullRequest(params);

    // Wait until AI review starts.
    await aiReviewStarted;

    // Trigger heartbeat renewal failure.
    await vi.advanceTimersByTimeAsync(60_000);

    // Finish AI review after lease has been lost.
    resolveAIReview(review as any);

    await expect(promise).rejects.toThrow(
      "Processing lease was lost."
    );

    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({
        repository: "test-owner/test-repo",
        pullNumber: 10,
      }),
      "Failed to renew processing lease"
    );

    expect(postGitHubReview).not.toHaveBeenCalled();
    expect(PRReview.updateOne).toHaveBeenCalledTimes(2);
  });

});
