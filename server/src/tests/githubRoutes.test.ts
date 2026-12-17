
import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";

vi.mock("../services/githubServices.js", () => ({
  getRepositories: vi.fn(),
  getPullRequests: vi.fn(),
  getPullRequestFiles: vi.fn(),
}));

import {
  getRepositories,
  getPullRequests,
  getPullRequestFiles,
} from "../services/githubServices.js";

import app from "../app.js";

describe("GitHub API Routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch repositories", async () => {
    vi.mocked(getRepositories).mockResolvedValue([
      { id: 1, name: "test-repo" },
    ] as any);

    const response = await request(app)
      .get("/api/github/repos")
      .query({ installationId: 123 });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.repositories).toHaveLength(1);
    expect(getRepositories).toHaveBeenCalledWith(123);
  });

  it("should fetch pull requests", async () => {
    vi.mocked(getPullRequests).mockResolvedValue([
      { number: 10, title: "Test PR" },
    ] as any);

    const response = await request(app)
      .get("/api/github/repos/test-owner/test-repo/pulls")
      .query({ installationId: 123 });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.pullRequests).toHaveLength(1);
    expect(getPullRequests).toHaveBeenCalledWith(
      123,
      "test-owner",
      "test-repo"
    );
  });

  it("should fetch changed files", async () => {
    vi.mocked(getPullRequestFiles).mockResolvedValue([
      { filename: "src/index.ts", status: "modified" },
    ] as any);

    const response = await request(app)
      .get("/api/github/repos/test-owner/test-repo/pulls/10/files")
      .query({ installationId: 123 });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.files).toHaveLength(1);
    expect(getPullRequestFiles).toHaveBeenCalledWith(
      123,
      "test-owner",
      "test-repo",
      10
    );
  });
});

it("should reject repositories request without installationId", async () => {
  const response = await request(app)
    .get("/api/github/repos");

  expect(response.status).toBe(400);
  expect(response.body.success).toBe(false);
  expect(response.body.message).toBe("Validation failed");
  expect(getRepositories).not.toHaveBeenCalled();
});

it("should reject invalid pull request number", async () => {
  const response = await request(app)
    .get("/api/github/repos/test-owner/test-repo/pulls/abc/files")
    .query({ installationId: 123 });

  expect(response.status).toBe(400);
  expect(response.body.success).toBe(false);
  expect(getPullRequestFiles).not.toHaveBeenCalled();
});


it("should handle GitHub repository not found error", async () => {
  const githubError = Object.assign(
    new Error("GitHub resource not found"),
    { statusCode: 404 }
  );

  vi.mocked(getRepositories).mockRejectedValueOnce(githubError);

  const response = await request(app)
    .get("/api/github/repos")
    .query({ installationId: 123 });

  expect(response.status).toBe(404);
  expect(response.body.success).toBe(false);
  expect(response.body.message).toBe(
    "GitHub resource not found"
  );
});

it("should handle GitHub 403 forbidden error", async () => {
  const githubError = Object.assign(
    new Error("GitHub access forbidden or rate limit exceeded"),
    { statusCode: 403 }
  );

  vi.mocked(getRepositories).mockRejectedValueOnce(githubError);

  const response = await request(app)
    .get("/api/github/repos")
    .query({ installationId: 123 });

  expect(response.status).toBe(403);
  expect(response.body.success).toBe(false);
  expect(response.body.message).toBe(
    "GitHub access forbidden or rate limit exceeded"
  );
});

it("should handle GitHub 401 authentication error", async () => {
  const githubError = Object.assign(
    new Error("GitHub authentication failed"),
    { statusCode: 401 }
  );

  vi.mocked(getRepositories).mockRejectedValueOnce(githubError);

  const response = await request(app)
    .get("/api/github/repos")
    .query({ installationId: 123 });

  expect(response.status).toBe(401);
  expect(response.body.success).toBe(false);
  expect(response.body.message).toBe(
    "GitHub authentication failed"
  );
});

it("should handle unexpected server errors", async () => {
  vi.mocked(getRepositories).mockRejectedValueOnce(
    new Error("Database connection details should not leak")
  );

  const response = await request(app)
    .get("/api/github/repos")
    .query({ installationId: 123 });

  expect(response.status).toBe(500);
  expect(response.body.success).toBe(false);
  expect(response.body.message).toBe("Internal server error");
  expect(response.body.message).not.toContain(
    "Database connection details"
  );
});


