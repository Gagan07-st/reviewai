import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileCode2,
  GitBranch,
  Info,
  RefreshCw,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { fetchPullRequestFiles, fetchPullRequests } from "../api/pullRequestApi";
import { extractApiErrorMessage } from "../api/axios";
import type { PullRequest, PullRequestFile } from "../types/github";
import { CardSkeleton, EmptyState, ErrorBanner } from "../components/common/StateViews";
import { formatRelativeTime, getFileExtension } from "../utils/formatters";
import "./WorkspacePages.css";

function statusPillClass(status: PullRequestFile["status"]): string {
  if (status === "added") return "pill-success";
  if (status === "removed") return "pill-error";
  if (status === "renamed") return "pill-warning";
  return "pill-neutral";
}

export default function PullRequestDetail() {
  const { owner = "", repo = "", number = "" } = useParams();
  const pullNumber = Number(number);
  const location = useLocation();
  const statePR = (location.state as { pullRequest?: PullRequest } | null)
    ?.pullRequest;

  const { installationId } = useApp();

  const [pullRequest, setPullRequest] = useState<PullRequest | null>(
    statePR ?? null
  );
  const [files, setFiles] = useState<PullRequestFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedFiles, setExpandedFiles] = useState<Record<string, boolean>>(
    {}
  );

  const loadDetail = useCallback(async () => {
    if (!installationId || !owner || !repo || !Number.isInteger(pullNumber) || pullNumber <= 0) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [fetchedFiles, prs] = await Promise.all([
        fetchPullRequestFiles(installationId, owner, repo, pullNumber),
        pullRequest
          ? Promise.resolve<PullRequest[] | null>(null)
          : fetchPullRequests(installationId, owner, repo),
      ]);

      setFiles(fetchedFiles);

      // Expand first 3 files with patches by default
      const initialExpanded: Record<string, boolean> = {};
      fetchedFiles.slice(0, 3).forEach((f) => {
        if (f.patch) initialExpanded[f.sha || f.filename] = true;
      });
      setExpandedFiles(initialExpanded);

      if (prs) {
        const match = prs.find((p) => p.number === pullNumber) ?? null;
        setPullRequest(match);
      }
    } catch (err) {
      setError(
        extractApiErrorMessage(err, "Unable to fetch pull request files.")
      );
    } finally {
      setLoading(false);
    }
  }, [installationId, owner, pullNumber, pullRequest, repo]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const toggleFile = (key: string) => {
    setExpandedFiles((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const totalAdditions = files.reduce((acc, f) => acc + (f.additions || 0), 0);
  const totalDeletions = files.reduce((acc, f) => acc + (f.deletions || 0), 0);

  return (
    <div>
      <div className="page-header-row">
        <div>
          <Link to="/pull-requests" className="btn btn-ghost btn-sm" style={{ paddingLeft: 0 }}>
            <ArrowLeft size={15} /> Back to Pull Requests
          </Link>
          <h2>
            {owner}/{repo} · #{pullNumber}
          </h2>
          <p className="page-subtitle">
            {pullRequest?.title || "Pull request changed files and diff inspection"}
          </p>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={loadDetail}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? "spin" : ""} /> Refresh
          </button>
          <a
            href={
              pullRequest?.html_url ||
              `https://github.com/${owner}/${repo}/pull/${pullNumber}`
            }
            target="_blank"
            rel="noreferrer"
            className="btn btn-primary btn-sm"
          >
            View on GitHub <ExternalLink size={14} />
          </a>
        </div>
      </div>

      {/* PR Metadata Card */}
      <div className="editorial-card pr-detail-header">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <h3 style={{ margin: 0, fontSize: "1.35rem" }}>
            {pullRequest?.title || `Pull Request #${pullNumber}`}
          </h3>
          {pullRequest && (
            <span
              className={`pill ${
                pullRequest.draft ? "pill-warning" : "pill-success"
              }`}
            >
              {pullRequest.draft ? "Draft" : pullRequest.state}
            </span>
          )}
        </div>

        {pullRequest?.body && (
          <p
            style={{
              margin: "12px 0 0",
              color: "var(--text-secondary)",
              fontSize: "0.9375rem",
              whiteSpace: "pre-wrap",
            }}
          >
            {pullRequest.body}
          </p>
        )}

        <div className="pr-detail-meta-strip">
          {pullRequest?.user?.login && (
            <span>
              Author: <strong>{pullRequest.user.login}</strong>
            </span>
          )}
          {pullRequest?.head?.ref && pullRequest?.base?.ref && (
            <span className="branch-pill">
              <GitBranch size={13} />
              {pullRequest.head.ref} → {pullRequest.base.ref}
            </span>
          )}
          {pullRequest?.updated_at && (
            <span>Updated {formatRelativeTime(pullRequest.updated_at)}</span>
          )}
          <span>
            {files.length} changed file{files.length === 1 ? "" : "s"} (
            <strong style={{ color: "var(--status-success-text)" }}>
              +{totalAdditions}
            </strong>{" "}
            /{" "}
            <strong style={{ color: "var(--status-error-text)" }}>
              -{totalDeletions}
            </strong>
            )
          </span>
        </div>
      </div>

      {/* Honest AI Review Findings Notice */}
      <div
        className="editorial-card"
        style={{
          padding: "16px 20px",
          marginBottom: 20,
          backgroundColor: "var(--bg-beige-subtle)",
          display: "flex",
          alignItems: "flex-start",
          gap: 12,
        }}
      >
        <Info
          size={18}
          style={{ color: "var(--accent-terracotta)", flexShrink: 0, marginTop: 2 }}
        />
        <div style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
          <strong style={{ color: "var(--text-charcoal)" }}>
            AI Review Findings Scope:
          </strong>{" "}
          ReviewAI&apos;s backend posts automated multi-agent findings directly
          as GitHub Pull Request review comments when webhook events arrive.
          Per-PR AI findings are not exposed via a separate backend REST
          endpoint—open the PR on GitHub to view posted agent comments.
        </div>
      </div>

      {error && (
        <div style={{ marginBottom: 20 }}>
          <ErrorBanner
            title="Could not load changed files"
            message={error}
            onRetry={loadDetail}
          />
        </div>
      )}

      {!installationId ? (
        <EmptyState
          icon={<FileCode2 size={22} />}
          title="No installation selected"
          description="Select a GitHub App installation ID in Repositories before inspecting pull request files."
        />
      ) : loading ? (
        <div className="pr-list">
          <CardSkeleton rows={4} />
          <CardSkeleton rows={4} />
        </div>
      ) : files.length === 0 ? (
        <EmptyState
          icon={<FileCode2 size={22} />}
          title="No changed files returned"
          description="GitHub did not return any file diffs for this pull request."
        />
      ) : (
        <div>
          {files.map((file) => {
            const key = file.sha || file.filename;
            const isExpanded = Boolean(expandedFiles[key]);
            const ext = getFileExtension(file.filename);

            return (
              <div key={key} className="editorial-card file-diff-card">
                <button
                  type="button"
                  className="file-diff-header"
                  onClick={() => toggleFile(key)}
                  aria-expanded={isExpanded}
                >
                  <div className="file-diff-name">
                    {isExpanded ? (
                      <ChevronDown size={16} />
                    ) : (
                      <ChevronRight size={16} />
                    )}
                    <span>{file.filename}</span>
                    <span className="pill pill-neutral">.{ext}</span>
                  </div>

                  <div className="file-diff-stats">
                    <span className={`pill ${statusPillClass(file.status)}`}>
                      {file.status}
                    </span>
                    <span style={{ color: "var(--status-success-text)", fontWeight: 600 }}>
                      +{file.additions}
                    </span>
                    <span style={{ color: "var(--status-error-text)", fontWeight: 600 }}>
                      -{file.deletions}
                    </span>
                  </div>
                </button>

                {isExpanded && (
                  <div className="diff-code-scroll">
                    {file.patch ? (
                      file.patch.split("\n").map((line, idx) => {
                        const cls = line.startsWith("+")
                          ? "add"
                          : line.startsWith("-")
                            ? "del"
                            : line.startsWith("@@")
                              ? "hunk"
                              : "";
                        return (
                          <div key={idx} className={`diff-line ${cls}`}>
                            {line || " "}
                          </div>
                        );
                      })
                    ) : (
                      <div
                        style={{
                          padding: "16px",
                          color: "var(--text-secondary)",
                          fontFamily: "var(--font-sans)",
                        }}
                      >
                        Diff patch not supplied by GitHub (binary file or large
                        diff).
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
