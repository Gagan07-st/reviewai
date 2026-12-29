
import logger from "../config/logger.js";
import githubApp from "../config/github.js";
import ApiError from "../utils/ApiError.js";
import type { RequestError } from "@octokit/request-error";
import type { Octokit } from "@octokit/rest";

// Handle GitHub API errors consistently
const handleGitHubError = (error: unknown): never => {
  const githubError = error as RequestError;
  const status = githubError.status;

  const message =
    error instanceof Error ? error.message : String(error);

  logger.error(
    { status, message },
    "GitHub API request failed"
  );

  if (status === 401) {
    throw new ApiError(
      401,
      "GitHub authentication failed. Reconnect your GitHub App."
    );
  }

  if (status === 403) {
    throw new ApiError(
      403,
      "GitHub permission denied. Check your App permissions."
    );
  }

  if (status === 429) {
    throw new ApiError(
      429,
      "GitHub API rate limit reached. Please try again later."
    );
  }

  if (status === 404) {
    throw new ApiError(
      404,
      "Repository or pull request was not found, or access is unavailable."
    );
  }

  if (status && status >= 500) {
    throw new ApiError(
      503,
      "GitHub service is temporarily unavailable."
    );
  }

  throw new ApiError(
    502,
    "Failed to communicate with GitHub."
  );
};

// Preserve our own validation errors
const rethrowError = (error: unknown): never => {
  if (error instanceof ApiError) {
    throw error;
  }

  return handleGitHubError(error);
};

// Get GitHub installation client
export const getInstallationClient = async (
  installationId: number
): Promise<Octokit> => {
  if (!Number.isInteger(installationId) || installationId <= 0) {
    throw new ApiError(400, "Invalid installation ID.");
  }

  try {
    return await githubApp.getInstallationOctokit(installationId);
  } catch (error) {
    return rethrowError(error);
  }
};

// Fetch repositories
export const getRepositories = async (installationId: number) => {
  try {
    const octokit = await getInstallationClient(installationId);

    return await octokit.paginate(
      octokit.rest.apps.listReposAccessibleToInstallation,
      { per_page: 100 }
    );
  } catch (error) {
    return rethrowError(error);
  }
};

// Fetch open pull requests
export const getPullRequests = async (
  installationId: number,
  owner: string,
  repo: string
) => {
  try {
    const octokit = await getInstallationClient(installationId);

    return await octokit.paginate(
      octokit.rest.pulls.list,
      {
        owner,
        repo,
        state: "open",
        per_page: 100,
      }
    );
  } catch (error) {
    return rethrowError(error);
  }
};

// Fetch changed files
export const getPullRequestFiles = async (
  installationId: number,
  owner: string,
  repo: string,
  pullNumber: number
) => {
  if (!Number.isInteger(pullNumber) || pullNumber <= 0) {
    throw new ApiError(400, "Invalid pull request number.");
  }

  try {
    const octokit = await getInstallationClient(installationId);

    return await octokit.paginate(
      octokit.rest.pulls.listFiles,
      {
        owner,
        repo,
        pull_number: pullNumber,
        per_page: 100,
      }
    );
  } catch (error) {
    return rethrowError(error);
  }
};

// Fetch pull request details
export const getPullRequestDetails = async (
  installationId: number,
  owner: string,
  repo: string,
  pullNumber: number
) => {
  if (!Number.isInteger(pullNumber) || pullNumber <= 0) {
    throw new ApiError(400, "Invalid pull request number.");
  }

  try {
    const octokit = await getInstallationClient(installationId);

    const response = await octokit.rest.pulls.get({
      owner,
      repo,
      pull_number: pullNumber,
    });

    return {
      commitId: response.data.head.sha,
      state: response.data.state,
      merged: response.data.merged,
    };
  } catch (error) {
    return rethrowError(error);
  }
};
