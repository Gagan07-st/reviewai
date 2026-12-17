
import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

// Mock BullMQ queue
vi.mock("../queues/prReviewQueue.js", () => ({
  prReviewQueue: {
    getJob: vi.fn(),
    add: vi.fn(),
  },
}));

// Mock logger
vi.mock("../config/logger.js", () => ({
  default: {
    info: vi.fn(),
    error: vi.fn(),
  },
}));

import { prReviewQueue } from "../queues/prReviewQueue.js";
import webhooks from "../webhooks/githubWebhook.js";

describe("GitHub Webhook Processing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // Reusable payload
  const createPayload = (
    action: string,
    installationId?: number
  ) => ({
    action,
    ...(installationId ? {
      installation: { id: installationId },
    } : {}),
    repository: {
      owner: { login: "test-owner" },
      name: "test-repo",
    },
    pull_request: {
      number: 10,
      head: { sha: "abc123" },
    },
  });

  // Test 1: Enqueue opened PR
  it("should enqueue a job for an opened pull request", async () => {
    vi.mocked(prReviewQueue.getJob).mockResolvedValueOnce(undefined);

    vi.mocked(prReviewQueue.add).mockResolvedValueOnce({
      id: "test-owner_test-repo_pr_10_abc123",
    } as any);

    await webhooks.receive({
      id: "delivery-001",
      name: "pull_request",
      payload: createPayload("opened", 123) as any,
    });

    expect(prReviewQueue.add).toHaveBeenCalledOnce();
  });

  // Test 2: Prevent duplicate jobs
  it("should prevent duplicate PR review jobs", async () => {
    vi.mocked(prReviewQueue.getJob).mockResolvedValueOnce({
      id: "test-owner_test-repo_pr_10_abc123",
    } as any);

    await webhooks.receive({
      id: "delivery-002",
      name: "pull_request",
      payload: createPayload("opened", 123) as any,
    });

    expect(prReviewQueue.getJob).toHaveBeenCalledOnce();
    expect(prReviewQueue.add).not.toHaveBeenCalled();
  });

  // Test 3: Missing installation ID
  it("should not enqueue a job when installation ID is missing", async () => {
    await webhooks.receive({
      id: "delivery-003",
      name: "pull_request",
      payload: createPayload("opened") as any,
    });

    expect(prReviewQueue.getJob).not.toHaveBeenCalled();
    expect(prReviewQueue.add).not.toHaveBeenCalled();
  });

  // Test 4: Verify correct queue job data
  it("should add the correct PR details to the queue", async () => {
    vi.mocked(prReviewQueue.getJob).mockResolvedValueOnce(undefined);

    vi.mocked(prReviewQueue.add).mockResolvedValueOnce({
      id: "test-owner_test-repo_pr_10_abc123",
    } as any);

    await webhooks.receive({
      id: "delivery-004",
      name: "pull_request",
      payload: createPayload("opened", 123) as any,
    });

    expect(prReviewQueue.add).toHaveBeenCalledWith(
      "review-pull-request",
      {
        installationId: 123,
        owner: "test-owner",
        repo: "test-repo",
        pullNumber: 10,
        headSha: "abc123",
        action: "opened",
      },
      {
        jobId: "test-owner_test-repo_pr_10_abc123",
      }
    );
  });

  // Test 5: Handle synchronize action
  it("should enqueue a job when a pull request is synchronized", async () => {
    vi.mocked(prReviewQueue.getJob).mockResolvedValueOnce(undefined);

    vi.mocked(prReviewQueue.add).mockResolvedValueOnce({
      id: "test-owner_test-repo_pr_10_abc123",
    } as any);

    await webhooks.receive({
      id: "delivery-005",
      name: "pull_request",
      payload: createPayload("synchronize", 123) as any,
    });

    expect(prReviewQueue.add).toHaveBeenCalledWith(
      "review-pull-request",
      expect.objectContaining({
        action: "synchronize",
      }),
      expect.any(Object)
    );
  });

  // Test 6: Handle reopened action
  it("should enqueue a job when a pull request is reopened", async () => {
    vi.mocked(prReviewQueue.getJob).mockResolvedValueOnce(undefined);

    vi.mocked(prReviewQueue.add).mockResolvedValueOnce({
      id: "test-owner_test-repo_pr_10_abc123",
    } as any);

    await webhooks.receive({
      id: "delivery-006",
      name: "pull_request",
      payload: createPayload("reopened", 123) as any,
    });

    expect(prReviewQueue.add).toHaveBeenCalledWith(
      "review-pull-request",
      expect.objectContaining({
        action: "reopened",
      }),
      expect.any(Object)
    );
  });

  // Test 7: Ignore unsupported action
  it("should ignore unsupported pull request actions", async () => {
    await webhooks.receive({
      id: "delivery-007",
      name: "pull_request",
      payload: createPayload("closed", 123) as any,
    });

    expect(prReviewQueue.add).not.toHaveBeenCalled();
    expect(prReviewQueue.getJob).not.toHaveBeenCalled();
  });
});
