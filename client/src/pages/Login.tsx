import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bot,
  GitBranch,
  GitPullRequest,
  Loader2,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { loginWithGitHub } from "../api/authApi";
import { useApp } from "../context/AppContext";
import "./Login.css";

export default function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    health,
    installationId,
    setInstallationId,
    refreshRepositories,
    authError,
  } = useApp();

  const [installInput, setInstallInput] = useState(
    installationId ? String(installationId) : ""
  );
  const [verifying, setVerifying] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(() => {
    const err = searchParams.get("error");
    return err ? `GitHub authentication returned an error: ${err}` : null;
  });

  const handleGitHubOAuth = () => {
    setLocalError(null);
    setRedirecting(true);
    loginWithGitHub();
  };

  const handleVerifySession = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const parsed = Number(installInput.trim());
    if (!Number.isInteger(parsed) || parsed <= 0) {
      setLocalError(
        "Please enter a valid positive GitHub App Installation ID to verify your session."
      );
      return;
    }

    setVerifying(true);
    setInstallationId(parsed);
    const ok = await refreshRepositories(parsed);
    setVerifying(false);

    if (ok) {
      navigate("/dashboard");
    } else {
      setLocalError(
        "Session verification failed. Please sign in with GitHub OAuth first or verify that this installation ID belongs to your account."
      );
    }
  };

  const displayedError = localError || authError;

  return (
    <div className="login-page">
      <div className="login-topbar">
        <Link to="/" className="btn btn-ghost btn-sm">
          <ArrowLeft size={16} /> Back to Home
        </Link>
        <div className="pill pill-neutral">
          <span
            className={`status-dot ${
              health.status === "healthy" ? "online" : "offline"
            }`}
          />
          Backend: {health.status === "healthy" ? "Online" : health.status}
        </div>
      </div>

      <div className="login-shell">
        <div className="login-editorial">
          <span className="eyebrow">REVIEWAI WORKSPACE ACCESS</span>
          <h1>Sign in with your GitHub account.</h1>
          <p className="login-lead">
            Authenticate via the existing GitHub OAuth flow. Your session is
            stored in an HTTP-only cookie—never in browser localStorage.
          </p>

          <div className="login-highlights">
            <div className="login-highlight-item">
              <ShieldCheck size={19} />
              <div>
                <strong>HTTP-Only JWT Cookie</strong>
                <span>Signed session cookie managed by the Express backend</span>
              </div>
            </div>
            <div className="login-highlight-item">
              <Zap size={19} />
              <div>
                <strong>Installation-Scoped Access</strong>
                <span>Only repositories in your authorized GitHub App installations</span>
              </div>
            </div>
            <div className="login-highlight-item">
              <Bot size={19} />
              <div>
                <strong>Multi-Agent PR Pipeline</strong>
                <span>Automatic Bug, Security, Performance &amp; Quality analysis</span>
              </div>
            </div>
          </div>
        </div>

        <div className="editorial-card login-card">
          <div className="login-card-brand">
            <span className="brand-badge">
              <GitPullRequest size={19} />
            </span>
            <div>
              <h2>Continue to ReviewAI</h2>
              <p>Connect GitHub or verify an active cookie session</p>
            </div>
          </div>

          {displayedError && (
            <div className="login-error-box" role="alert">
              <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{displayedError}</span>
            </div>
          )}

          <button
            type="button"
            className="btn btn-primary btn-lg login-full-btn"
            onClick={handleGitHubOAuth}
            disabled={redirecting}
          >
            {redirecting ? (
              <>
                <Loader2 size={18} className="spin" /> Redirecting to GitHub...
              </>
            ) : (
              <>
                <GitBranch size={18} /> Login with GitHub
              </>
            )}
          </button>

          <div className="login-divider">
            <span>Already authenticated?</span>
          </div>

          <form onSubmit={handleVerifySession} className="login-verify-form">
            <label htmlFor="installation-id-input" className="field-label">
              GitHub App Installation ID
            </label>
            <input
              id="installation-id-input"
              type="number"
              min={1}
              inputMode="numeric"
              className="editorial-input"
              placeholder="e.g. 190147202"
              value={installInput}
              onChange={(e) => setInstallInput(e.target.value)}
            />
            <span className="field-hint">
              Found in your GitHub App installation URL or OAuth callback payload.
            </span>

            <button
              type="submit"
              className="btn btn-secondary login-full-btn"
              disabled={verifying}
            >
              {verifying ? (
                <>
                  <Loader2 size={16} className="spin" /> Verifying Session...
                </>
              ) : (
                <>
                  Verify Session &amp; Open Dashboard <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
