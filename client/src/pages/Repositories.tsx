import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  ExternalLink,
  FolderGit2,
  GitBranch,
  GitPullRequest,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { CardSkeleton, EmptyState, ErrorBanner } from "../components/common/StateViews";
import { formatRelativeTime } from "../utils/formatters";
import "./WorkspacePages.css";

export default function Repositories() {
  const {
    installationId,
    savedInstallations,
    setInstallationId,
    addInstallationId,
    removeInstallationId,
    repositories,
    loadingRepos,
    reposError,
    refreshRepositories,
    searchQuery,
    setSearchQuery,
    pushToast,
  } = useApp();

  const [newInstallInput, setNewInstallInput] = useState("");
  const [visibilityFilter, setVisibilityFilter] = useState<
    "all" | "public" | "private"
  >("all");
  const [languageFilter, setLanguageFilter] = useState<string>("all");

  const languages = useMemo(() => {
    const set = new Set<string>();
    for (const repo of repositories) {
      if (repo.language) set.add(repo.language);
    }
    return Array.from(set).sort();
  }, [repositories]);

  const filteredRepos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return repositories.filter((repo) => {
      if (visibilityFilter === "private" && !repo.private) return false;
      if (visibilityFilter === "public" && repo.private) return false;
      if (languageFilter !== "all" && repo.language !== languageFilter) {
        return false;
      }
      if (!q) return true;
      return (
        repo.name.toLowerCase().includes(q) ||
        repo.full_name.toLowerCase().includes(q) ||
        repo.owner.login.toLowerCase().includes(q) ||
        (repo.description ?? "").toLowerCase().includes(q)
      );
    });
  }, [languageFilter, repositories, searchQuery, visibilityFilter]);

  const handleAddInstallation = (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number(newInstallInput.trim());
    if (!Number.isInteger(parsed) || parsed <= 0) {
      pushToast("error", "Enter a valid positive GitHub Installation ID.");
      return;
    }
    addInstallationId(parsed);
    setNewInstallInput("");
    pushToast("success", `Switched to installation #${parsed}`);
  };

  return (
    <div>
      <div className="page-header-row">
        <div>
          <span className="eyebrow">GITHUB INSTALLATIONS</span>
          <h2>Connected Repositories</h2>
          <p className="page-subtitle">
            Browse repositories accessible to your authenticated GitHub App
            installation.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => refreshRepositories()}
          disabled={loadingRepos || !installationId}
        >
          <RefreshCw size={15} className={loadingRepos ? "spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Installation Selector */}
      <div className="editorial-card controls-bar">
        <div className="controls-group">
          <label
            htmlFor="install-select"
            style={{ fontSize: "0.85rem", fontWeight: 600 }}
          >
            Installation:
          </label>
          {savedInstallations.length > 0 ? (
            <select
              id="install-select"
              className="editorial-select"
              value={installationId ?? ""}
              onChange={(e) => setInstallationId(Number(e.target.value))}
            >
              {savedInstallations.map((id) => (
                <option key={id} value={id}>
                  GitHub App #{id}
                </option>
              ))}
            </select>
          ) : (
            <span className="pill pill-neutral">None saved</span>
          )}

          {installationId && savedInstallations.length > 1 && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => removeInstallationId(installationId)}
              title="Remove current installation from saved list"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>

        <form onSubmit={handleAddInstallation} className="controls-group">
          <input
            type="number"
            min={1}
            inputMode="numeric"
            className="editorial-input"
            style={{ width: 190, padding: "8px 12px" }}
            placeholder="Add Installation ID..."
            value={newInstallInput}
            onChange={(e) => setNewInstallInput(e.target.value)}
            aria-label="Add GitHub Installation ID"
          />
          <button type="submit" className="btn btn-primary btn-sm">
            <Plus size={15} /> Load
          </button>
        </form>
      </div>

      {/* Search & Filters */}
      <div className="editorial-card controls-bar">
        <div className="inline-input-wrap">
          <Search size={15} />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, owner, or description..."
            aria-label="Search repositories"
          />
        </div>

        <div className="controls-group">
          <select
            className="editorial-select"
            value={visibilityFilter}
            onChange={(e) =>
              setVisibilityFilter(
                e.target.value as "all" | "public" | "private"
              )
            }
            aria-label="Filter by visibility"
          >
            <option value="all">All Visibility</option>
            <option value="public">Public Only</option>
            <option value="private">Private Only</option>
          </select>

          <select
            className="editorial-select"
            value={languageFilter}
            onChange={(e) => setLanguageFilter(e.target.value)}
            aria-label="Filter by language"
          >
            <option value="all">All Languages</option>
            {languages.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
        </div>
      </div>

      {reposError && (
        <div style={{ marginBottom: 20 }}>
          <ErrorBanner
            title="Could not load repositories"
            message={reposError}
            onRetry={() => refreshRepositories()}
            action={
              <Link to="/login" className="btn btn-primary btn-sm">
                <GitBranch size={14} /> Sign In
              </Link>
            }
          />
        </div>
      )}

      {!installationId ? (
        <EmptyState
          icon={<FolderGit2 size={22} />}
          title="No installation selected"
          description="Enter your GitHub App Installation ID above to fetch repositories from /api/github/repos."
        />
      ) : loadingRepos ? (
        <div className="repo-grid">
          <CardSkeleton rows={3} />
          <CardSkeleton rows={3} />
          <CardSkeleton rows={3} />
        </div>
      ) : filteredRepos.length === 0 ? (
        <EmptyState
          icon={<FolderGit2 size={22} />}
          title="No matching repositories"
          description={
            repositories.length === 0
              ? "No repositories were returned for this installation."
              : "Try clearing your search or visibility filters."
          }
        />
      ) : (
        <div className="repo-grid">
          {filteredRepos.map((repo) => (
            <article
              key={repo.id}
              className="editorial-card editorial-card-interactive repo-card"
            >
              <div className="repo-card-top">
                <div className="repo-owner-row">
                  {repo.owner.avatar_url ? (
                    <img
                      src={repo.owner.avatar_url}
                      alt={repo.owner.login}
                      className="repo-avatar"
                    />
                  ) : (
                    <div className="stat-icon">
                      <FolderGit2 size={16} />
                    </div>
                  )}
                  <div style={{ minWidth: 0 }}>
                    <div className="repo-name">{repo.name}</div>
                    <div className="repo-owner-label">{repo.owner.login}</div>
                  </div>
                </div>

                <span
                  className={`pill ${
                    repo.private ? "pill-warning" : "pill-neutral"
                  }`}
                >
                  {repo.private ? "Private" : "Public"}
                </span>
              </div>

              <p className="repo-description">
                {repo.description || "No repository description provided."}
              </p>

              <div className="repo-meta-row">
                {repo.language && (
                  <span className="pill pill-terracotta">{repo.language}</span>
                )}
                {repo.default_branch && (
                  <span>Branch: {repo.default_branch}</span>
                )}
                {repo.updated_at && (
                  <span>Updated {formatRelativeTime(repo.updated_at)}</span>
                )}
              </div>

              <div className="repo-actions">
                <Link
                  to={`/pull-requests?repo=${encodeURIComponent(repo.full_name)}`}
                  className="btn btn-secondary btn-sm"
                >
                  <GitPullRequest size={14} /> Pull Requests
                </Link>

                <a
                  href={repo.html_url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-ghost btn-sm"
                >
                  GitHub <ExternalLink size={14} />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
