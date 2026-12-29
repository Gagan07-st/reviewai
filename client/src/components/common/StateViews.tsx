import { AlertCircle, Inbox, RefreshCw } from "lucide-react";
import type { ReactNode } from "react";

export function CardSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="editorial-card" style={{ padding: "24px" }}>
      <div className="skeleton" style={{ height: 18, width: "38%", marginBottom: 14 }} />
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="skeleton"
          style={{
            height: 14,
            width: idx === rows - 1 ? "64%" : "92%",
            marginBottom: idx === rows - 1 ? 0 : 10,
          }}
        />
      ))}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div
      className="editorial-card"
      style={{
        padding: "44px 28px",
        textAlign: "center",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "12px",
      }}
    >
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: "14px",
          backgroundColor: "var(--bg-beige-subtle)",
          border: "1px solid var(--border-warm)",
          color: "var(--accent-terracotta)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {icon ?? <Inbox size={22} />}
      </div>
      <h3 style={{ fontSize: "1.25rem", margin: 0 }}>{title}</h3>
      <p
        style={{
          color: "var(--text-secondary)",
          maxWidth: 460,
          margin: 0,
          fontSize: "0.9375rem",
        }}
      >
        {description}
      </p>
      {action && <div style={{ marginTop: 8 }}>{action}</div>}
    </div>
  );
}

export function ErrorBanner({
  title = "Unable to load data",
  message,
  onRetry,
  action,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  action?: ReactNode;
}) {
  return (
    <div
      className="editorial-card"
      style={{
        padding: "20px 24px",
        borderColor: "var(--status-error-border)",
        backgroundColor: "var(--status-error-bg)",
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "16px",
      }}
      role="alert"
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: "12px" }}>
        <AlertCircle
          size={20}
          style={{ color: "var(--status-error-text)", flexShrink: 0, marginTop: 2 }}
        />
        <div>
          <strong style={{ color: "var(--status-error-text)", display: "block" }}>
            {title}
          </strong>
          <span style={{ color: "var(--text-charcoal)", fontSize: "0.9rem" }}>
            {message}
          </span>
        </div>
      </div>

      <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
        {onRetry && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
            <RefreshCw size={14} /> Retry
          </button>
        )}
        {action}
      </div>
    </div>
  );
}
