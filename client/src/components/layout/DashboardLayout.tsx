import { useState, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  Bell,
  Bot,
  FolderGit2,
  GitPullRequest,
  LayoutDashboard,
  LogIn,
  Menu,
  Search,
  Settings,
  UserCheck,
  X,
} from "lucide-react";
import { useApp } from "../../context/AppContext";
import "./DashboardLayout.css";

function getPageTitle(pathname: string): string {
  if (pathname.startsWith("/repositories")) return "Repositories";
  if (pathname.startsWith("/pull-requests/")) return "Pull Request Detail";
  if (pathname.startsWith("/pull-requests")) return "Pull Requests";
  if (pathname.startsWith("/ai-reviews")) return "AI Reviews";
  if (pathname.startsWith("/settings")) return "Settings";
  return "Dashboard";
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const location = useLocation();
  const {
    installationId,
    health,
    isAuthenticated,
    searchQuery,
    setSearchQuery,
    notifications,
    markAllNotificationsRead,
    compactDensity,
  } = useApp();

  const pageTitle = getPageTitle(location.pathname);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <div className="workspace-shell">
      <div
        className={`workspace-backdrop ${mobileMenuOpen ? "open" : ""}`}
        onClick={closeMenu}
      />

      <aside className={`workspace-sidebar ${mobileMenuOpen ? "open" : ""}`}>
        <div className="sidebar-brand-row">
          <Link to="/" className="brand-mark" onClick={closeMenu}>
            <span className="brand-badge" style={{ width: 34, height: 34 }}>
              <GitPullRequest size={17} />
            </span>
            <span style={{ fontSize: "1.2rem" }}>ReviewAI</span>
          </Link>

          <button
            type="button"
            className="sidebar-close-btn"
            onClick={closeMenu}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-install-box">
          <div className="sidebar-install-label">
            <span>Installation</span>
            <span
              className={`pill ${isAuthenticated ? "pill-success" : "pill-neutral"}`}
              style={{ padding: "2px 8px", fontSize: "0.7rem" }}
            >
              {isAuthenticated ? "Active" : "Guest"}
            </span>
          </div>
          <div className="sidebar-install-value">
            {installationId ? `GitHub App #${installationId}` : "Not selected"}
          </div>
        </div>

        <p className="sidebar-section-title">Workspace</p>
        <nav className="sidebar-nav" aria-label="Dashboard navigation">
          <NavLink
            to="/dashboard"
            onClick={closeMenu}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "active" : ""}`
            }
          >
            <LayoutDashboard size={18} /> Dashboard
          </NavLink>

          <NavLink
            to="/repositories"
            onClick={closeMenu}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "active" : ""}`
            }
          >
            <FolderGit2 size={18} /> Repositories
          </NavLink>

          <NavLink
            to="/pull-requests"
            onClick={closeMenu}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "active" : ""}`
            }
          >
            <GitPullRequest size={18} /> Pull Requests
          </NavLink>

          <NavLink
            to="/ai-reviews"
            onClick={closeMenu}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "active" : ""}`
            }
          >
            <Bot size={18} /> AI Reviews
          </NavLink>

          <NavLink
            to="/settings"
            onClick={closeMenu}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "active" : ""}`
            }
          >
            <Settings size={18} /> Settings
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-health-card">
            <div className="sidebar-health-row">
              <strong>Backend API</strong>
              <span
                className={`pill ${
                  health.status === "healthy" ? "pill-success" : "pill-error"
                }`}
                style={{ padding: "2px 8px", fontSize: "0.7rem" }}
              >
                {health.status}
              </span>
            </div>
            <span style={{ color: "var(--text-secondary)" }}>
              Database: {health.services?.database ?? "unknown"}
            </span>
          </div>

          <Link to="/login" className="btn btn-secondary btn-sm" onClick={closeMenu}>
            <LogIn size={15} />
            {isAuthenticated ? "Switch GitHub Account" : "Sign In with GitHub"}
          </Link>
        </div>
      </aside>

      <div className="workspace-main">
        <header className="workspace-topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="topbar-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            <h1 className="topbar-title">{pageTitle}</h1>
          </div>

          <div className="topbar-right">
            <div className="topbar-search">
              <Search size={15} />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search repos or PRs..."
                aria-label="Search repositories or pull requests"
              />
            </div>

            <div className="notif-wrapper">
              <button
                type="button"
                className="topbar-icon-btn"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Toggle notifications"
                aria-expanded={notifOpen}
              >
                <Bell size={18} />
                {unreadCount > 0 && <span className="notif-badge" />}
              </button>

              {notifOpen && (
                <div className="notif-dropdown" role="dialog" aria-label="Notifications">
                  <div className="notif-head">
                    <strong style={{ fontSize: "0.9rem" }}>Activity</strong>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ padding: "4px 8px", fontSize: "0.75rem" }}
                        onClick={markAllNotificationsRead}
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  {notifications.length === 0 ? (
                    <p
                      style={{
                        margin: "12px 0",
                        fontSize: "0.85rem",
                        color: "var(--text-secondary)",
                        textAlign: "center",
                      }}
                    >
                      No recent API events yet.
                    </p>
                  ) : (
                    <div className="notif-list">
                      {notifications.map((item) => (
                        <div
                          key={item.id}
                          className={`notif-item ${!item.read ? "unread" : ""}`}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              marginBottom: 2,
                            }}
                          >
                            <strong>{item.title}</strong>
                            <span style={{ color: "var(--text-muted)" }}>
                              {item.timestamp}
                            </span>
                          </div>
                          <div style={{ color: "var(--text-secondary)" }}>
                            {item.detail}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <Link to="/settings" className="profile-pill">
              <UserCheck
                size={16}
                style={{
                  color: isAuthenticated
                    ? "var(--accent-terracotta)"
                    : "var(--text-muted)",
                }}
              />
              <span className="profile-pill-text">
                {isAuthenticated ? "GitHub Session" : "Not Signed In"}
              </span>
            </Link>
          </div>
        </header>

        <main className={`workspace-content ${compactDensity ? "compact" : ""}`}>
          {children}
        </main>

        <footer className="workspace-footer">
          <span>
            ReviewAI · Automated Pull Request Reviewer (LangGraph + Gemini)
          </span>
          <span>
            {installationId
              ? `Active Installation: #${installationId}`
              : "No installation selected"}
          </span>
        </footer>
      </div>
    </div>
  );
}
