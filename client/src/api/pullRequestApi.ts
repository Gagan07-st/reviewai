import api from "./axios";
import type { PullRequest, PullRequestFile } from "../types/github";

export async function fetchPullRequests(
  installationId: number,
  owner: string,
  repo: string
): Promise<PullRequest[]> {
  const response = await api.get<{
    success: boolean;
    pullRequests: PullRequest[];
  }>(
    `/api/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls`,
    {
      params: { installationId },
    }
  );
  return response.data.pullRequests ?? [];
}

export async function fetchPullRequestFiles(
  installationId: number,
  owner: string,
  repo: string,
  pullNumber: number
): Promise<PullRequestFile[]> {
  const response = await api.get<{
    success: boolean;
    files: PullRequestFile[];
  }>(
    `/api/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls/${pullNumber}/files`,
    {
      params: { installationId },
    }
  );
  return response.data.files ?? [];
}
