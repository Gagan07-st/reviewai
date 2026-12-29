import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  ExternalLink,
  GitPullRequest,
  RefreshCw,
  Search,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { useOpenPullRequests } from "../hooks/useOpenPullRequests";
import { CardSkeleton, EmptyState, ErrorBanner } from "../components/common/StateViews";
import { formatRelativeTime, formatShortDate } from "../utils/formatters";
import "./WorkspacePages.css";

export default function PullRequests() {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    installationId,
    repositories,
    loadingRepos,
    searchQuery,
    setSearchQuery,
  } = useApp();

  const selectedRepo = searchParams.get("repo") || "all";
  const [draftFilter, setDraftFilter] = useState<"all" | "ready" | "draft">(
    "all"
  );

  const targetRepos = useMemo(() => {
    if (selectedRepo === "all") return repositories;
    return repositories.filter((r) => r.full_name === selectedRepo);
  }, [repositories, selectedRepo]);

  const { items, loading, error, refresh } = useOpenPullRequests(
    installationId,
    targetRepos,
    selectedRepo === "all" ? 12 : 1
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter(({ repoFullName, pullRequest }) => {
      if (draftFilter === "draft" && !pullRequest.draft) return false;
      if (draftFilter === "ready" && pullRequest.draft) return false;
      if (!q) return true;
      return (
        repoFullName.toLowerCase().includes(q) ||
        pullRequest.title.toLowerCase().includes(q) ||
        String(pullRequest.number).includes(q) ||
        (pullRequest.user?.login ?? "").toLowerCase().includes(q)
      );
    });
  }, [draftFilter, items, searchQuery]);

  const handleRepoSelect = (value: string) => {
    if (value === "all") {
      searchParams.delete("repo");
    } else {
      searchParams.set("repo", value);
    }
    setSearchParams(searchParams, { replace: true });
  };

  return (
    <div>
      <div className="page-header-row">
        <div>
          <span className="eyebrow">OPEN PULL REQUESTS</span>
          <h2>Pull Requests</h2>
          <p className="page-subtitle">
            Inspect open pull requests across your connected GitHub repositories
            and open detailed diff views.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={refresh}
          disabled={loading || loadingRepos}
        >
          <RefreshCw size={15} className={loading ? "spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="editorial-card controls-bar">
        <div className="inline-input-wrap">
          <Search size={15} />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search PR title, #number, author..."
            aria-label="Search pull requests"
          />
        </div>

        <div className="controls-group">
          <select
            className="editorial-select"
            value={selectedRepo}
            onChange={(e) => handleRepoSelect(e.target.value)}
            aria-label="Filter by repository"
          >
            <option value="all">All Repositories ({repositories.length})</option>
            {repositories.map((repo) => (
              <option key={repo.id} value={repo.full_name}>
                {repo.full_name}
              </option>
            ))}
          </select>

          <select
            className="editorial-select"
            value={draftFilter}
            onChange={(e) =>
              setDraftFilter(e.target.value as "all" | "ready" | "draft")
            }
            aria-label="Filter by draft status"
          >
            <option value="all">All Statuses</option>
            <option value="ready">Ready for Review</option>
            <option value="draft">Drafts Only</option>
          </select>
        </div>
      </div>

      {error && (
        <div style={{ marginBottom: 20 }}>
          <ErrorBanner
            title="Unable to fetch pull requests"
            message={error}
            onRetry={refresh}
          />
        </div>
      )}

      {loadingRepos || loading ? (
        <div className="pr-list">
          <CardSkeleton rows={2} />
          <CardSkeleton rows={2} />
          <CardSkeleton rows={2} />
        </div>
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={<GitPullRequest size={22} />}
          title="No open pull requests"
          description={
            repositories.length === 0
              ? "Load repositories for an authenticated installation first."
              : "No open pull requests match the selected repository or search filter."
          }
          action={
            repositories.length === 0 ? (
              <Link to="/repositories" className="btn btn-primary btn-sm">
                Go to Repositories
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="pr-list">
          {filteredItems.map(({ repoFullName, owner, repo, pullRequest }) => (
            <article
              key={`${repoFullName}-${pullRequest.id}`}
              className="editorial-card editorial-card-interactive pr-card"
            >
              <div className="pr-card-main">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 6,
                    flexWrap: "wrap",
                  }}
                >
                  <span className="pill pill-neutral">{repoFullName}</span>
                  <span
                    className={`pill ${
                      pullRequest.draft ? "pill-warning" : "pill-success"
                    }`}
                  >
                    {pullRequest.draft ? "Draft" : "Open"}
                  </span>
                </div>

                <Link
                  to={`/pull-requests/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${pullRequest.number}`}
                  state={{ pullRequest }}
                  className="pr-card-title"
                >
                  #{pullRequest.number} · {pullRequest.title}
                </Link>

                <div className="pr-card-meta">
                  <span>
                    Author:{" "}
                    <strong>{pullRequest.user?.login ?? "Unknown"}</strong>
                  </span>
                  <span>Created {formatShortDate(pullRequest.created_at)}</span>
                  <span>
                    Updated {formatRelativeTime(pullRequest.updated_at)}
                  </span>
                </div>
              </div>

              <div className="pr-card-actions">
                <Link
                  to={`/pull-requests/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${pullRequest.number}`}
                  state={{ pullRequest }}
                  className="btn btn-primary btn-sm"
                >
                  Inspect Files <ArrowRight size={14} />
                </Link>
                <a
                  href={pullRequest.html_url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary btn-sm"
                  aria-label={`View PR #${pullRequest.number} on GitHub`}
                >
                  <ExternalLink size={14} />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
