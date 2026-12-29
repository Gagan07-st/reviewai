import { useCallback, useEffect, useState } from "react";
import { fetchPullRequests } from "../api/pullRequestApi";
import { extractApiErrorMessage } from "../api/axios";
import type { PullRequest, Repository } from "../types/github";

export interface RepoPullRequestItem {
  repoFullName: string;
  owner: string;
  repo: string;
  pullRequest: PullRequest;
}

export function useOpenPullRequests(
  installationId: number | null,
  repositories: Repository[],
  maxReposToScan = 10
) {
  const [items, setItems] = useState<RepoPullRequestItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!installationId || repositories.length === 0) {
      setItems([]);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const targetRepos = repositories.slice(0, maxReposToScan);
      const results = await Promise.allSettled(
        targetRepos.map(async (repo) => {
          const prs = await fetchPullRequests(
            installationId,
            repo.owner.login,
            repo.name
          );
          return prs.map((pullRequest) => ({
            repoFullName: repo.full_name,
            owner: repo.owner.login,
            repo: repo.name,
            pullRequest,
          }));
        })
      );

      const collected: RepoPullRequestItem[] = [];
      let firstError: string | null = null;

      for (const result of results) {
        if (result.status === "fulfilled") {
          collected.push(...result.value);
        } else if (!firstError) {
          firstError = extractApiErrorMessage(
            result.reason,
            "Failed to fetch pull requests for one or more repositories."
          );
        }
      }

      collected.sort(
        (a, b) =>
          new Date(b.pullRequest.updated_at).getTime() -
          new Date(a.pullRequest.updated_at).getTime()
      );

      setItems(collected);
      if (collected.length === 0 && firstError) {
        setError(firstError);
      }
    } catch (err) {
      setError(extractApiErrorMessage(err, "Unable to fetch pull requests."));
    } finally {
      setLoading(false);
    }
  }, [installationId, maxReposToScan, repositories]);

  useEffect(() => {
    load();
  }, [load]);

  return {
    items,
    loading,
    error,
    refresh: load,
  };
}
