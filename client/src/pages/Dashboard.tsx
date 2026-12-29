import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  ExternalLink,
  FolderGit2,
  GitBranch,
  GitPullRequest,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { loginWithGitHub } from "../api/authApi";
import { useApp } from "../context/AppContext";
import { useOpenPullRequests } from "../hooks/useOpenPullRequests";
import { REVIEW_AGENTS } from "../components/common/AgentDefinitions";
import { CardSkeleton, EmptyState, ErrorBanner } from "../components/common/StateViews";
import { formatRelativeTime } from "../utils/formatters";
import "./Dashboard.css";

export default function Dashboard() {
  const {
    installationId,
    repositories,
    loadingRepos,
    reposError,
    isAuthenticated,
    refreshRepositories,
    searchQuery,
  } = useApp();

  const {
    items: openPRs,
    loading: loadingPRs,
    error: prsError,
    refresh: refreshPRs,
  } = useOpenPullRequests(installationId, repositories, 10);

  const query = searchQuery.trim().toLowerCase();
  const filteredPRs = openPRs.filter(({ repoFullName, pullRequest }) => {
    if (!query) return true;
    return (
      repoFullName.toLowerCase().includes(query) ||
      pullRequest.title.toLowerCase().includes(query) ||
      String(pullRequest.number).includes(query) ||
      (pullRequest.user?.login ?? "").toLowerCase().includes(query)
    );
  });

  const handleRefreshAll = async () => {
    await refreshRepositories();
    await refreshPRs();
  };

  return (
    <div>
      <div className="page-header-row">
        <div>
          <span className="eyebrow">OVERVIEW</span>
          <h2>Welcome back to ReviewAI</h2>
          <p className="page-subtitle">
            Monitor connected GitHub repositories, open pull requests, and your
            multi-agent review pipeline.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleRefreshAll}
          disabled={loadingRepos || loadingPRs}
        >
          <RefreshCw
            size={15}
            className={loadingRepos || loadingPRs ? "spin" : ""}
          />
          Refresh Data
        </button>
      </div>

      {(!isAuthenticated || !installationId) && (
        <div className="editorial-card onboarding-banner">
          <div>
            <strong style={{ fontSize: "1.05rem", display: "block", marginBottom: 4 }}>
              {!isAuthenticated
                ? "Sign in with GitHub to load live repositories"
                : "Select or enter a GitHub App Installation ID"}
            </strong>
            <span style={{ color: "var(--text-secondary)", fontSize: "0.92rem" }}>
              {!isAuthenticated
                ? "Connect your GitHub account via OAuth or verify an active session with your installation ID."
                : "Add your GitHub App installation ID in Repositories or Settings to view repositories and pull requests."}
            </span>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {!isAuthenticated && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={loginWithGitHub}
              >
                <GitBranch size={15} /> Connect GitHub
              </button>
            )}
            <Link to="/repositories" className="btn btn-secondary btn-sm">
              Manage Installations <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      )}

      {reposError && (
        <div style={{ marginBottom: 20 }}>
          <ErrorBanner
            title="Repository fetch error"
            message={reposError}
            onRetry={handleRefreshAll}
          />
        </div>
      )}

      {/* Statistics Cards */}
      <section className="stats-grid" aria-label="Workspace statistics">
        <div className="editorial-card stat-card">
          <div className="stat-head">
            <span>Connected Repositories</span>
            <span className="stat-icon">
              <FolderGit2 size={16} />
            </span>
          </div>
          <div className="stat-value">
            {loadingRepos ? "..." : installationId ? repositories.length : "—"}
          </div>
          <span className="stat-caption">
            {installationId
              ? `Installation #${installationId}`
              : "No installation selected"}
          </span>
        </div>

        <div className="editorial-card stat-card">
          <div className="stat-head">
            <span>Open Pull Requests</span>
            <span className="stat-icon">
              <GitPullRequest size={16} />
            </span>
          </div>
          <div className="stat-value">
            {loadingPRs ? "..." : installationId ? openPRs.length : "—"}
          </div>
          <span className="stat-caption">
            {repositories.length > 10
              ? "Scanned across first 10 repositories"
              : "Across connected repositories"}
          </span>
        </div>

        <div className="editorial-card stat-card">
          <div className="stat-head">
            <span>Reviews Completed</span>
            <span className="stat-icon">
              <CheckCircle2 size={16} />
            </span>
          </div>
          <div className="stat-value unavailable">Unavailable via API</div>
          <span className="stat-caption">
            Tracked in backend PRReview model; no REST stats endpoint exposed.
          </span>
        </div>

        <div className="editorial-card stat-card">
          <div className="stat-head">
            <span>Issues Detected</span>
            <span className="stat-icon">
              <ShieldAlert size={16} />
            </span>
          </div>
          <div className="stat-value unavailable">Unavailable via API</div>
          <span className="stat-caption">
            Findings are posted directly as GitHub PR review comments.
          </span>
        </div>
      </section>

      <div className="dashboard-split">
        {/* Recent Pull Requests */}
        <section className="editorial-card panel-card">
          <div className="panel-head">
            <h3>Recent Pull Requests</h3>
            <Link to="/pull-requests" className="btn btn-ghost btn-sm">
              View All <ArrowRight size={14} />
            </Link>
          </div>

          {loadingRepos || loadingPRs ? (
            <CardSkeleton rows={4} />
          ) : prsError ? (
            <ErrorBanner message={prsError} onRetry={refreshPRs} />
          ) : filteredPRs.length === 0 ? (
            <EmptyState
              icon={<GitPullRequest size={22} />}
              title="No open pull requests found"
              description={
                repositories.length === 0
                  ? "Connect a GitHub installation with repositories to inspect open pull requests."
                  : "There are currently no open pull requests matching your filter."
              }
            />
          ) : (
            <div className="pr-compact-list">
              {filteredPRs.slice(0, 6).map(({ repoFullName, owner, repo, pullRequest }) => (
                <div key={pullRequest.id} className="pr-compact-row">
                  <div className="pr-compact-main">
                    <Link
                      to={`/pull-requests/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${pullRequest.number}`}
                      className="pr-compact-title"
                    >
                      #{pullRequest.number} · {pullRequest.title}
                    </Link>
                    <div className="pr-compact-meta">
                      <span>{repoFullName}</span>
                      {pullRequest.user?.login && (
                        <span>by {pullRequest.user.login}</span>
                      )}
                      <span>Updated {formatRelativeTime(pullRequest.updated_at)}</span>
                    </div>
                  </div>

                  <div className="pr-compact-actions">
                    <span
                      className={`pill ${
                        pullRequest.draft ? "pill-warning" : "pill-success"
                      }`}
                    >
                      {pullRequest.draft ? "Draft" : pullRequest.state}
                    </span>
                    <a
                      href={pullRequest.html_url}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-ghost btn-sm"
                      aria-label={`Open PR #${pullRequest.number} on GitHub`}
                    >
                      <ExternalLink size={14} />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* AI Review Overview */}
        <section className="editorial-card panel-card">
          <div className="panel-head">
            <h3>AI Review Pipeline</h3>
            <Link to="/ai-reviews" className="btn btn-ghost btn-sm">
              Inspect <ArrowRight size={14} />
            </Link>
          </div>

          <p
            style={{
              margin: "0 0 14px",
              fontSize: "0.88rem",
              color: "var(--text-secondary)",
            }}
          >
            Pull requests are analyzed asynchronously via GitHub webhooks,
            BullMQ, and LangGraph using four Gemini-powered agents:
          </p>

          <div className="agent-overview-list">
            {REVIEW_AGENTS.map((agent) => (
              <div key={agent.id} className="agent-overview-item">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                  }}
                >
                  <strong>{agent.name}</strong>
                  <Bot size={15} style={{ color: "var(--accent-terracotta)" }} />
                </div>
                <span>{agent.outputFormat}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
