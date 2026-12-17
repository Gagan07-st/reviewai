
import githubApp from "../config/github.js";
import ApiError from "../utils/ApiError.js";
import type { RequestError } from "@octokit/request-error";

export const getInstallationClient = async (
  installationId: number
) => {
  if (!Number.isInteger(installationId) || installationId <= 0) {
    throw new Error("Invalid installation ID");
  }

  return await githubApp.getInstallationOctokit(installationId);
};
// Fetch repositories
export const getRepositories = async (installationId: number) => {
  const octokit = await getInstallationClient(installationId);

const response =
  await octokit.paginate(
    octokit.rest.apps.listReposAccessibleToInstallation,
    {
      per_page: 100,
    }
  );

return response;

  
};

// Fetch open pull requests
export const getPullRequests = async (
  installationId: number,
  owner: string,
  repo: string
) => {
  const octokit = await getInstallationClient(installationId);

const response = await octokit.paginate(
  octokit.rest.pulls.list,
  {
    owner,
    repo,
    state: "open",
    per_page: 100,
  }
);

return response;
};

// Fetch changed files
export const getPullRequestFiles = async (
  installationId: number,
  owner: string,
  repo: string,
  pullNumber: number
) => {
  const octokit = await getInstallationClient(installationId);

const response = await octokit.paginate(
  octokit.rest.pulls.listFiles,
  {
    owner,
    repo,
    pull_number: pullNumber,
    per_page: 100,
  }
);

return response;
  
};
export const getPullRequestDetails = async (
  installationId: number,
  owner: string,
  repo: string,
  pullNumber: number
) => {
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
};
