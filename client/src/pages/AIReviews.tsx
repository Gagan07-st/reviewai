import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  GitPullRequest,
  Inbox,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { REVIEW_AGENTS } from "../components/common/AgentDefinitions";
import { EmptyState } from "../components/common/StateViews";
import "./WorkspacePages.css";

const AGENT_ICONS = {
  bug: AlertTriangle,
  security: ShieldCheck,
  performance: Zap,
  quality: Sparkles,
};

export default function AIReviews() {
  const { health, installationId } = useApp();

  return (
    <div>
      <div className="page-header-row">
        <div>
          <span className="eyebrow">MULTI-AGENT ORCHESTRATION</span>
          <h2>AI Reviews</h2>
          <p className="page-subtitle">
            Four specialized Gemini-powered LangGraph agents analyze every pull
            request triggered by your GitHub App webhooks.
          </p>
        </div>

        <Link to="/pull-requests" className="btn btn-primary btn-sm">
          <GitPullRequest size={15} /> Browse Open PRs
        </Link>
      </div>

      {/* Review Lifecycle States */}
      <div
        className="editorial-card"
        style={{ padding: "22px 24px", marginBottom: 22 }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            marginBottom: 14,
          }}
        >
          <h3 style={{ margin: 0, fontSize: "1.2rem" }}>
            Backend Review Lifecycle States
          </h3>
          <span
            className={`pill ${
              health.status === "healthy" ? "pill-success" : "pill-neutral"
            }`}
          >
            Worker Backend: {health.status}
          </span>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: 12,
          }}
        >
          <div className="agent-overview-item">
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <Clock size={15} style={{ color: "var(--status-warning-text)" }} />
              <strong>Processing</strong>
            </div>
            <span>
              Webhook verified and claimed in MongoDB (`PRReview`); BullMQ worker
              is running the LangGraph graph.
            </span>
          </div>

          <div className="agent-overview-item">
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <CheckCircle2 size={15} style={{ color: "var(--status-success-text)" }} />
              <strong>Completed</strong>
            </div>
            <span>
              All four agents finished and deduplicated review comments were
              published to the GitHub PR.
            </span>
          </div>

          <div className="agent-overview-item">
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <AlertTriangle size={15} style={{ color: "var(--status-error-text)" }} />
              <strong>Failed</strong>
            </div>
            <span>
              Job failed after BullMQ retries or encountered a GitHub/Gemini API
              error during execution.
            </span>
          </div>

          <div className="agent-overview-item">
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <Inbox size={15} style={{ color: "var(--text-secondary)" }} />
              <strong>No Review Data Available</strong>
            </div>
            <span>
              Current backend does not expose a REST endpoint to query stored
              `PRReview` records.
            </span>
          </div>
        </div>
      </div>

      {/* Four Agents */}
      <h3 style={{ fontSize: "1.35rem", marginBottom: 14 }}>
        Active Review Agents
      </h3>
      <div className="settings-grid" style={{ marginBottom: 24 }}>
        {REVIEW_AGENTS.map((agent) => {
          const Icon = AGENT_ICONS[agent.id];
          return (
            <article key={agent.id} className="editorial-card settings-card">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="stat-icon">
                    <Icon size={17} />
                  </span>
                  <h3>{agent.name}</h3>
                </div>
                <span className="pill pill-terracotta">LangGraph Node</span>
              </div>

              <p
                style={{
                  margin: 0,
                  color: "var(--text-secondary)",
                  fontSize: "0.92rem",
                  lineHeight: 1.6,
                }}
              >
                {agent.role}
              </p>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {agent.focusAreas.map((area) => (
                  <span key={area} className="pill pill-neutral">
                    {area}
                  </span>
                ))}
              </div>

              <div
                style={{
                  paddingTop: 10,
                  borderTop: "1px solid var(--border-warm)",
                  fontSize: "0.82rem",
                  color: "var(--text-secondary)",
                }}
              >
                <strong>Output:</strong> {agent.outputFormat}
              </div>
            </article>
          );
        })}
      </div>

      {/* Real Review Results State */}
      <EmptyState
        icon={<Bot size={22} />}
        title="No review data available via REST API"
        description={
          installationId
            ? `AI reviews for installation #${installationId} are triggered automatically by GitHub webhooks and posted directly onto GitHub Pull Requests. Because the existing backend does not expose a GET /api/reviews endpoint, live review logs are viewed on GitHub.`
            : "Connect a GitHub App installation and open a pull request on GitHub to trigger automated webhook reviews."
        }
        action={
          <Link to="/pull-requests" className="btn btn-secondary btn-sm">
            View Open Pull Requests
          </Link>
        }
      />
    </div>
  );
}
