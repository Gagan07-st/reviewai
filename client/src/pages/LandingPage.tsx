import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  FileCode2,
  GitBranch,
  GitPullRequest,
  Lock,
  Menu,
  ShieldCheck,
  Sparkles,
  Webhook,
  X,
  Zap,
} from "lucide-react";
import { loginWithGitHub } from "../api/authApi";
import { REVIEW_AGENTS } from "../components/common/AgentDefinitions";
import "./LandingPage.css";

const FAQ_ITEMS = [
  {
    q: "How is ReviewAI different from a general-purpose AI chatbot?",
    a: "Instead of pasting snippets into a chat window, ReviewAI connects directly to your GitHub App installation. On every pull request event, a BullMQ worker fetches the exact diff and routes it through four specialized LangGraph agents—Bug, Security, Performance, and Code Quality—before posting structured feedback back to GitHub.",
  },
  {
    q: "Does ReviewAI store my source code?",
    a: "No. Pull request diffs are fetched on demand via your GitHub App installation token during webhook processing. The database stores user installation metadata, webhook delivery deduplication records, and PR review status tracking—not your repository source tree.",
  },
  {
    q: "How are GitHub tokens and sessions protected?",
    a: "OAuth access tokens are encrypted with AES-256-GCM before persistence, webhook payloads are verified using HMAC-SHA256 signatures, and browser sessions use HTTP-only JWT cookies rather than localStorage tokens.",
  },
  {
    q: "What happens when multiple commits are pushed quickly to a PR?",
    a: "ReviewAI uses Redis-backed BullMQ queues and a unique (repository, pullNumber, commitId) review claim lock so duplicate webhook deliveries are safely deduplicated without posting redundant comments.",
  },
];

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  return (
    <div className="landing-root">
      <header className="landing-nav-wrap">
        <nav className="landing-nav" aria-label="Primary navigation">
          <Link to="/" className="brand-mark">
            <span className="brand-badge" aria-hidden="true">
              <GitPullRequest size={20} />
            </span>
            <span>ReviewAI</span>
          </Link>

          <div className="landing-links">
            <a href="#features">Features</a>
            <a href="#how-it-works">How It Works</a>
            <a href="#security">Security</a>
            <a href="#faq">FAQ</a>
          </div>

          <div className="landing-nav-actions">
            <Link to="/login" className="btn btn-ghost btn-sm">
              Sign In
            </Link>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={loginWithGitHub}
            >
              Get Started with GitHub
            </button>
          </div>

          <button
            type="button"
            className="landing-menu-btn"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </nav>

        <div className={`landing-mobile-drawer ${mobileMenuOpen ? "open" : ""}`}>
          <div className="landing-mobile-links">
            <a href="#features" onClick={() => setMobileMenuOpen(false)}>
              Features
            </a>
            <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>
              How It Works
            </a>
            <a href="#security" onClick={() => setMobileMenuOpen(false)}>
              Security
            </a>
            <a href="#faq" onClick={() => setMobileMenuOpen(false)}>
              FAQ
            </a>
          </div>
          <div className="landing-mobile-actions">
            <Link
              to="/login"
              className="btn btn-secondary"
              onClick={() => setMobileMenuOpen(false)}
            >
              Sign In
            </Link>
            <button
              type="button"
              className="btn btn-primary"
              onClick={loginWithGitHub}
            >
              Get Started with GitHub
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="hero-section">
          <div className="landing-container hero-grid">
            <div>
              <span className="eyebrow hero-eyebrow">
                AUTOMATED PULL REQUEST INTELLIGENCE
              </span>
              <h1 className="hero-title">
                Ship Better Code. Review Smarter.
              </h1>
              <p className="hero-description">
                An AI-powered code review platform that analyzes your pull
                requests for bugs, security vulnerabilities, performance issues,
                and code quality.
              </p>

              <div className="hero-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={loginWithGitHub}
                >
                  <GitBranch size={18} />
                  Connect GitHub
                </button>
                <a href="#features" className="btn btn-secondary btn-lg">
                  Explore Features
                  <ArrowRight size={17} />
                </a>
              </div>

              <div className="hero-meta">
                <span className="hero-meta-item">
                  <CheckCircle2 size={16} />
                  GitHub App &amp; OAuth integrated
                </span>
                <span className="hero-meta-item">
                  <CheckCircle2 size={16} />
                  4 specialized LangGraph agents
                </span>
                <span className="hero-meta-item">
                  <CheckCircle2 size={16} />
                  HTTP-only JWT session security
                </span>
              </div>
            </div>

            {/* Editorial Code Review Visual */}
            <div className="hero-visual" aria-label="Sample automated pull request review">
              <div className="hero-visual-header">
                <div className="hero-visual-title">
                  <GitPullRequest size={16} style={{ color: "var(--accent-terracotta)" }} />
                  <span>PR #142 · Add webhook signature check</span>
                </div>
                <span className="pill pill-terracotta">4 Agents Active</span>
              </div>

              <div className="hero-visual-body">
                <div className="code-snippet-box">
                  <div className="code-snippet-head">
                    <span>src/webhooks/githubWebhook.ts</span>
                    <span>+4 / -2</span>
                  </div>
                  <div className="code-line removed">
                    <span className="code-line-num">28</span>
                    <span>- if (signature === expected) return next();</span>
                  </div>
                  <div className="code-line added">
                    <span className="code-line-num">28</span>
                    <span>+ if (crypto.timingSafeEqual(sigBuf, expBuf)) return next();</span>
                  </div>
                </div>

                <div className="agent-note-card">
                  <div className="agent-note-head">
                    <strong style={{ fontSize: "0.875rem" }}>
                      Security Analysis Agent
                    </strong>
                    <span className="pill pill-success">Resolved</span>
                  </div>
                  <p>
                    Replaced direct string equality with constant-time{" "}
                    <code>crypto.timingSafeEqual</code> after validating buffer
                    lengths to prevent timing side-channel leaks.
                  </p>
                </div>

                <div className="agent-summary-strip">
                  <div className="agent-mini-pill">
                    <span>Bug Detection</span>
                    <span className="pill pill-success">0 issues</span>
                  </div>
                  <div className="agent-mini-pill">
                    <span>Performance</span>
                    <span className="pill pill-neutral">O(1) check</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Overview */}
        <section id="features" className="landing-section">
          <div className="landing-container">
            <div className="section-header">
              <span className="eyebrow">FEATURES</span>
              <h2>Built for thoughtful engineering teams</h2>
              <p>
                Every pull request is inspected with disciplined, deterministic
                orchestration—never noisy guesswork.
              </p>
            </div>

            <div className="grid-3">
              <article className="editorial-card editorial-card-interactive feature-card">
                <div className="feature-icon">
                  <Bot size={21} />
                </div>
                <h3>Multi-Agent Depth</h3>
                <p>
                  Four focused Gemini-powered LangGraph agents examine diffs
                  independently for bugs, security risks, performance
                  bottlenecks, and maintainability.
                </p>
              </article>

              <article className="editorial-card editorial-card-interactive feature-card">
                <div className="feature-icon">
                  <Zap size={21} />
                </div>
                <h3>Queue-Backed Reliability</h3>
                <p>
                  Webhook events are enqueued in BullMQ with Redis so large
                  pull requests process asynchronously with automatic retries
                  and deduplication.
                </p>
              </article>

              <article className="editorial-card editorial-card-interactive feature-card">
                <div className="feature-icon">
                  <FileCode2 size={21} />
                </div>
                <h3>Repository &amp; Diff Visibility</h3>
                <p>
                  Browse connected GitHub App installations, inspect open pull
                  requests, and review changed files and patches directly in
                  your workspace.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="landing-section">
          <div className="landing-container">
            <div className="section-header">
              <span className="eyebrow">HOW IT WORKS</span>
              <h2>From pull request opened to actionable feedback</h2>
              <p>
                Connect your GitHub App once. ReviewAI handles webhook
                verification, diff parsing, and multi-agent analysis
                automatically.
              </p>
            </div>

            <div className="grid-3">
              <div className="editorial-card step-card">
                <div className="step-number">01</div>
                <h3>Connect GitHub App</h3>
                <p style={{ color: "var(--text-secondary)", margin: 0 }}>
                  Sign in with GitHub OAuth to authorize your account and link
                  your GitHub App installations securely via HTTP-only cookies.
                </p>
              </div>
              <div className="editorial-card step-card">
                <div className="step-number">02</div>
                <h3>Webhook Enqueues Diff</h3>
                <p style={{ color: "var(--text-secondary)", margin: 0 }}>
                  When a PR is opened or updated, the backend verifies the
                  HMAC signature and dispatches a deduplicated BullMQ job.
                </p>
              </div>
              <div className="editorial-card step-card">
                <div className="step-number">03</div>
                <h3>Agents Review &amp; Publish</h3>
                <p style={{ color: "var(--text-secondary)", margin: 0 }}>
                  LangGraph orchestrates all four specialist agents and posts
                  deduplicated review comments straight to your GitHub PR.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Multi-Agent Architecture */}
        <section className="landing-section">
          <div className="landing-container">
            <div className="section-header">
              <span className="eyebrow">MULTI-AGENT ARCHITECTURE</span>
              <h2>Four specialized reviewers on every diff</h2>
              <p>
                Instead of one monolithic prompt, ReviewAI splits analysis
                across dedicated domain agents in a LangGraph workflow.
              </p>
            </div>

            <div className="grid-4">
              {REVIEW_AGENTS.map((agent) => (
                <article
                  key={agent.id}
                  className="editorial-card editorial-card-interactive feature-card"
                >
                  <div className="feature-icon">
                    <Sparkles size={19} />
                  </div>
                  <h3 style={{ fontSize: "1.15rem" }}>{agent.name}</h3>
                  <p style={{ marginBottom: 14 }}>{agent.role}</p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {agent.focusAreas.map((area) => (
                      <span key={area} className="pill pill-neutral">
                        {area}
                      </span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Security & Reliability */}
        <section id="security" className="landing-section">
          <div className="landing-container">
            <div className="section-header">
              <span className="eyebrow">SECURITY &amp; RELIABILITY</span>
              <h2>Engineered with strict trust boundaries</h2>
              <p>
                Built for production codebases with cryptographic verification
                at every boundary.
              </p>
            </div>

            <div className="grid-2">
              <div className="editorial-card feature-card">
                <div className="feature-icon">
                  <Lock size={20} />
                </div>
                <h3>Encrypted Tokens &amp; HTTP-Only Sessions</h3>
                <p>
                  GitHub OAuth tokens are encrypted at rest, and authenticated
                  sessions use HTTP-only, SameSite=Lax JWT cookies—never
                  exposed to browser localStorage.
                </p>
              </div>
              <div className="editorial-card feature-card">
                <div className="feature-icon">
                  <ShieldCheck size={20} />
                </div>
                <h3>Verified Webhooks &amp; Installation Isolation</h3>
                <p>
                  Every GitHub webhook is validated with HMAC-SHA256 before
                  parsing, and every API request verifies installation
                  ownership against the authenticated user.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Supported Development Workflow */}
        <section className="landing-section">
          <div className="landing-container">
            <div className="section-header">
              <span className="eyebrow">WORKFLOW</span>
              <h2>Fits naturally into your GitHub workflow</h2>
            </div>

            <div className="workflow-track">
              <div className="editorial-card workflow-node">
                <GitBranch size={20} style={{ color: "var(--accent-terracotta)" }} />
                <strong>1. Push Branch</strong>
                <span>Open or sync a PR on GitHub</span>
              </div>
              <div className="editorial-card workflow-node">
                <Webhook size={20} style={{ color: "var(--accent-terracotta)" }} />
                <strong>2. Webhook</strong>
                <span>HMAC-verified event delivery</span>
              </div>
              <div className="editorial-card workflow-node">
                <Zap size={20} style={{ color: "var(--accent-terracotta)" }} />
                <strong>3. BullMQ Queue</strong>
                <span>Deduplicated async job</span>
              </div>
              <div className="editorial-card workflow-node">
                <Bot size={20} style={{ color: "var(--accent-terracotta)" }} />
                <strong>4. LangGraph</strong>
                <span>4 Gemini agents inspect diffs</span>
              </div>
              <div className="editorial-card workflow-node">
                <GitPullRequest size={20} style={{ color: "var(--accent-terracotta)" }} />
                <strong>5. PR Review</strong>
                <span>Findings posted on GitHub</span>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="landing-section">
          <div className="landing-container">
            <div className="section-header">
              <span className="eyebrow">FAQ</span>
              <h2>Common questions, honest answers</h2>
            </div>

            <div className="faq-list">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={item.q} className={`faq-item ${isOpen ? "open" : ""}`}>
                    <button
                      type="button"
                      className="faq-trigger"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                    >
                      <span className="faq-question">{item.q}</span>
                      <ChevronDown size={20} className="faq-chevron" />
                    </button>
                    {isOpen && <div className="faq-answer">{item.a}</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="landing-section">
          <div className="landing-container">
            <div className="cta-box">
              <span className="eyebrow">GET STARTED</span>
              <h2>Ready for calmer, sharper code reviews?</h2>
              <p>
                Connect your GitHub account to inspect your repositories,
                open pull requests, and changed files in ReviewAI.
              </p>
              <div style={{ display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={loginWithGitHub}
                >
                  <GitBranch size={18} />
                  Connect GitHub
                </button>
                <Link to="/dashboard" className="btn btn-secondary btn-lg">
                  Open Workspace
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-container landing-footer-inner">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span className="brand-badge" style={{ width: 30, height: 30, borderRadius: 8 }}>
              <GitPullRequest size={15} />
            </span>
            <span>
              <strong>ReviewAI</strong> · Automated PR Reviewer powered by LangGraph &amp; Gemini
            </span>
          </div>
          <div className="landing-footer-links">
            <a href="#features">Features</a>
            <a href="#how-it-works">How It Works</a>
            <a href="#security">Security</a>
            <a href="#faq">FAQ</a>
            <Link to="/login">Sign In</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
