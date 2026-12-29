import { useState, type FormEvent } from "react";
import {
  CheckCircle2,
  GitBranch,
  Info,
  KeyRound,
  LogOut,
  Plus,
  RefreshCw,
  Server,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { API_BASE_URL } from "../api/axios";
import { loginWithGitHub } from "../api/authApi";
import { useApp } from "../context/AppContext";
import { formatUptime } from "../utils/formatters";
import "./WorkspacePages.css";

export default function SettingsPage() {
  const {
    installationId,
    savedInstallations,
    setInstallationId,
    addInstallationId,
    removeInstallationId,
    health,
    refreshHealth,
    refreshRepositories,
    isAuthenticated,
    compactDensity,
    setCompactDensity,
    clearLocalWorkspaceState,
    pushToast,
  } = useApp();

  const [newInstallInput, setNewInstallInput] = useState("");
  const [checkingSession, setCheckingSession] = useState(false);

  const handleAddInstallation = (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number(newInstallInput.trim());
    if (!Number.isInteger(parsed) || parsed <= 0) {
      pushToast("error", "Please enter a valid positive Installation ID.");
      return;
    }
    addInstallationId(parsed);
    setNewInstallInput("");
    pushToast("success", `Installation #${parsed} saved and selected.`);
  };

  const handleVerifySession = async () => {
    setCheckingSession(true);
    await refreshHealth();
    const ok = await refreshRepositories();
    setCheckingSession(false);
    if (ok) {
      pushToast("success", "Authenticated session verified against backend.");
    } else {
      pushToast(
        "info",
        "Could not verify repositories. Sign in with GitHub or check your installation ID."
      );
    }
  };

  return (
    <div>
      <div className="page-header-row">
        <div>
          <span className="eyebrow">PREFERENCES &amp; CONNECTIONS</span>
          <h2>Settings</h2>
          <p className="page-subtitle">
            Manage your GitHub OAuth connection, saved App installations, and
            workspace display preferences.
          </p>
        </div>
      </div>

      <div className="settings-grid">
        {/* GitHub Account */}
        <section className="editorial-card settings-card">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span className="stat-icon">
              <GitBranch size={17} />
            </span>
            <h3>GitHub Account</h3>
          </div>

          <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.9rem" }}>
            Authentication is handled by the backend endpoint{" "}
            <code>GET /api/auth/github</code> using an HTTP-only{" "}
            <code>access_token</code> cookie.
          </p>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span>Session Status:</span>
            <span
              className={`pill ${
                isAuthenticated ? "pill-success" : "pill-neutral"
              }`}
            >
              {isAuthenticated ? (
                <>
                  <CheckCircle2 size={13} /> Verified Active
                </>
              ) : (
                "Unverified / Signed Out"
              )}
            </span>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 4 }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={loginWithGitHub}
            >
              <GitBranch size={14} /> Reconnect GitHub OAuth
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleVerifySession}
              disabled={checkingSession}
            >
              <RefreshCw
                size={14}
                className={checkingSession ? "spin" : ""}
              />
              Verify Session
            </button>
          </div>
        </section>

        {/* Connected Installations */}
        <section className="editorial-card settings-card">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span className="stat-icon">
              <KeyRound size={17} />
            </span>
            <h3>Connected Installations</h3>
          </div>

          <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.9rem" }}>
            Select or save GitHub App installation IDs you want to inspect in
            Repositories and Pull Requests.
          </p>

          <form
            onSubmit={handleAddInstallation}
            style={{ display: "flex", gap: 8, flexWrap: "wrap" }}
          >
            <input
              type="number"
              min={1}
              inputMode="numeric"
              className="editorial-input"
              style={{ flex: 1, minWidth: 160, padding: "9px 12px" }}
              placeholder="Enter Installation ID"
              value={newInstallInput}
              onChange={(e) => setNewInstallInput(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm">
              <Plus size={14} /> Add
            </button>
          </form>

          {savedInstallations.length === 0 ? (
            <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
              No saved installations yet.
            </span>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {savedInstallations.map((id) => (
                <div
                  key={id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "8px 12px",
                    borderRadius: "var(--radius-sm)",
                    backgroundColor: "var(--bg-cream)",
                    border:
                      id === installationId
                        ? "1px solid var(--accent-terracotta)"
                        : "1px solid var(--border-warm)",
                  }}
                >
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ padding: "2px 6px" }}
                    onClick={() => setInstallationId(id)}
                  >
                    Installation #{id}
                    {id === installationId && (
                      <span className="pill pill-terracotta" style={{ marginLeft: 8 }}>
                        Active
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => removeInstallationId(id)}
                    aria-label={`Remove installation ${id}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Workspace Preferences & Appearance */}
        <section className="editorial-card settings-card">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span className="stat-icon">
              <SlidersHorizontal size={17} />
            </span>
            <h3>Workspace &amp; Appearance</h3>
          </div>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              padding: "10px 12px",
              borderRadius: "var(--radius-md)",
              backgroundColor: "var(--bg-cream)",
              border: "1px solid var(--border-warm)",
              cursor: "pointer",
            }}
          >
            <div>
              <strong style={{ display: "block", fontSize: "0.9rem" }}>
                Compact Workspace Density
              </strong>
              <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                Reduces outer workspace padding for dense code review sessions
              </span>
            </div>
            <input
              type="checkbox"
              checked={compactDensity}
              onChange={(e) => setCompactDensity(e.target.checked)}
            />
          </label>

          <div
            style={{
              padding: "12px",
              borderRadius: "var(--radius-md)",
              backgroundColor: "var(--bg-beige-subtle)",
              border: "1px solid var(--border-warm)",
              fontSize: "0.84rem",
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Server size={14} style={{ color: "var(--accent-terracotta)" }} />
              <strong>Backend Endpoint:</strong> <code>{API_BASE_URL}</code>
            </div>
            <div>
              <strong>Health:</strong> {health.status} ·{" "}
              <strong>Database:</strong> {health.services?.database ?? "unknown"} ·{" "}
              <strong>Uptime:</strong> {formatUptime(health.uptime)}
            </div>
          </div>
        </section>

        {/* Account Information & Sign-Out */}
        <section className="editorial-card settings-card">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span className="stat-icon">
              <LogOut size={17} />
            </span>
            <h3>Account &amp; Sign-Out</h3>
          </div>

          <div
            style={{
              padding: "12px 14px",
              borderRadius: "var(--radius-md)",
              backgroundColor: "var(--status-warning-bg)",
              border: "1px solid var(--status-warning-border)",
              fontSize: "0.84rem",
              color: "var(--text-charcoal)",
              display: "flex",
              gap: 10,
              alignItems: "flex-start",
            }}
          >
            <Info
              size={16}
              style={{
                color: "var(--status-warning-text)",
                flexShrink: 0,
                marginTop: 2,
              }}
            />
            <div>
              <strong>Backend Limitation:</strong> The existing backend does not
              expose a <code>/api/auth/me</code> profile endpoint or a{" "}
              <code>/api/auth/logout</code> cookie-clearing endpoint. Clearing
              local workspace state resets saved installation IDs and UI
              preferences in this browser, but does{" "}
              <strong>not</strong> invalidate the HTTP-only{" "}
              <code>access_token</code> cookie (which expires automatically in 1
              hour).
            </div>
          </div>

          <div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={clearLocalWorkspaceState}
            >
              <LogOut size={14} /> Clear Local Workspace State
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
