
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../config/github.js", () => ({
  default: {
    getInstallationOctokit: vi.fn(),
  },
}));

import githubApp from "../config/github.js";

import {
  getInstallationClient,
  getRepositories,
  getPullRequests,
  getPullRequestFiles,
  getPullRequestDetails,
} from "../services/githubServices.js";

describe("GitHub Services", () => {
  const paginate = vi.fn();
  const get = vi.fn();

  const mockOctokit = {
    paginate,
    rest: {
      apps: {
        listReposAccessibleToInstallation: vi.fn(),
      },
      pulls: {
        list: vi.fn(),
        listFiles: vi.fn(),
        get,
      },
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(
      githubApp.getInstallationOctokit
    ).mockResolvedValue(mockOctokit as any);
  });

  it("should return installation Octokit client", async () => {
    const result = await getInstallationClient(123);

    expect(
      githubApp.getInstallationOctokit
    ).toHaveBeenCalledWith(123);

    expect(result).toBe(mockOctokit);
  });

  it("should reject invalid installation IDs", async () => {
    await expect(
      getInstallationClient(0)
    ).rejects.toThrow("Invalid installation ID");

    await expect(
      getInstallationClient(-1)
    ).rejects.toThrow("Invalid installation ID");

    await expect(
      getInstallationClient(1.5)
    ).rejects.toThrow("Invalid installation ID");

    expect(
      githubApp.getInstallationOctokit
    ).not.toHaveBeenCalled();
  });

  it("should fetch accessible repositories", async () => {
    const repositories = [{ id: 1, name: "test-repo" }];

    paginate.mockResolvedValueOnce(repositories);

    const result = await getRepositories(123);

    expect(result).toEqual(repositories);

    expect(paginate).toHaveBeenCalledWith(
      mockOctokit.rest.apps.listReposAccessibleToInstallation,
      { per_page: 100 }
    );
  });

  it("should fetch open pull requests", async () => {
    const pullRequests = [{ number: 10 }];

    paginate.mockResolvedValueOnce(pullRequests);

    const result = await getPullRequests(
      123,
      "test-owner",
      "test-repo"
    );

    expect(result).toEqual(pullRequests);

    expect(paginate).toHaveBeenCalledWith(
      mockOctokit.rest.pulls.list,
      {
        owner: "test-owner",
        repo: "test-repo",
        state: "open",
        per_page: 100,
      }
    );
  });

  it("should fetch changed files of a pull request", async () => {
    const files = [{ filename: "src/app.ts" }];

    paginate.mockResolvedValueOnce(files);

    const result = await getPullRequestFiles(
      123,
      "test-owner",
      "test-repo",
      10
    );

    expect(result).toEqual(files);

    expect(paginate).toHaveBeenCalledWith(
      mockOctokit.rest.pulls.listFiles,
      {
        owner: "test-owner",
        repo: "test-repo",
        pull_number: 10,
        per_page: 100,
      }
    );
  });

  it("should fetch pull request details", async () => {
    get.mockResolvedValueOnce({
      data: {
        head: { sha: "abc123" },
        state: "open",
        merged: false,
      },
    });

    const result = await getPullRequestDetails(
      123,
      "test-owner",
      "test-repo",
      10
    );

    expect(result).toEqual({
      commitId: "abc123",
      state: "open",
      merged: false,
    });

    expect(get).toHaveBeenCalledWith({
      owner: "test-owner",
      repo: "test-repo",
      pull_number: 10,
    });
  });
});

