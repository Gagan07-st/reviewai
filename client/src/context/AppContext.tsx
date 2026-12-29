import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import axios from "axios";
import { checkHealth, fetchRepositories } from "../api/githubApi";
import { extractApiErrorMessage } from "../api/axios";
import type { HealthResponse, Repository } from "../types/github";

export interface ToastMessage {
  id: number;
  type: "success" | "error" | "info";
  text: string;
}

export interface WorkspaceNotification {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  read: boolean;
  tone: "info" | "success" | "warning" | "error";
}

interface AppContextValue {
  installationId: number | null;
  savedInstallations: number[];
  setInstallationId: (id: number) => void;
  addInstallationId: (id: number) => void;
  removeInstallationId: (id: number) => void;
  health: HealthResponse;
  refreshHealth: () => Promise<void>;
  repositories: Repository[];
  loadingRepos: boolean;
  reposError: string | null;
  isAuthenticated: boolean;
  authStatusChecked: boolean;
  authError: string | null;
  refreshRepositories: (overrideId?: number) => Promise<boolean>;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  toasts: ToastMessage[];
  pushToast: (type: ToastMessage["type"], text: string) => void;
  notifications: WorkspaceNotification[];
  markAllNotificationsRead: () => void;
  clearLocalWorkspaceState: () => void;
  compactDensity: boolean;
  setCompactDensity: (compact: boolean) => void;
}

const STORAGE_KEYS = {
  installationId: "reviewai_installation_id",
  installations: "reviewai_installations",
  compactDensity: "reviewai_compact_density",
};

function consumeOAuthRedirectParams(): number[] {
  try {
    const params = new URLSearchParams(window.location.search);
    const rawIds = params.get("installationIds");
    const authStatus = params.get("auth");
    if (!rawIds && !authStatus) return [];

    const parsed = (rawIds ?? "")
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n > 0);

    // Clean OAuth query params from the address bar
    params.delete("auth");
    params.delete("installationIds");
    const nextSearch = params.toString();
    const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}`;
    window.history.replaceState({}, "", nextUrl);

    return parsed;
  } catch {
    return [];
  }
}

function loadSavedInstallations(): number[] {
  const oauthIds = consumeOAuthRedirectParams();
  let existing: number[] = [];
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.installations);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        existing = parsed.filter(
          (n): n is number =>
            typeof n === "number" && Number.isInteger(n) && n > 0
        );
      }
    }
  } catch {
    existing = [];
  }

  if (oauthIds.length > 0) {
    const merged = Array.from(new Set([...oauthIds, ...existing]));
    localStorage.setItem(STORAGE_KEYS.installations, JSON.stringify(merged));
    localStorage.setItem(STORAGE_KEYS.installationId, String(oauthIds[0]));
    return merged;
  }

  return existing;
}

function loadActiveInstallationId(saved: number[]): number | null {
  const raw = Number(localStorage.getItem(STORAGE_KEYS.installationId));
  if (Number.isInteger(raw) && raw > 0) return raw;
  return saved.length > 0 ? saved[0] : null;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [savedInstallations, setSavedInstallations] = useState<number[]>(() =>
    loadSavedInstallations()
  );
  const [installationId, setInstallationIdState] = useState<number | null>(() =>
    loadActiveInstallationId(loadSavedInstallations())
  );

  const [health, setHealth] = useState<HealthResponse>({
    success: false,
    status: "offline",
    services: { database: "unknown" },
  });

  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [loadingRepos, setLoadingRepos] = useState(false);
  const [reposError, setReposError] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authStatusChecked, setAuthStatusChecked] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [notifications, setNotifications] = useState<WorkspaceNotification[]>([]);
  const [compactDensity, setCompactDensityState] = useState<boolean>(() => {
    return localStorage.getItem(STORAGE_KEYS.compactDensity) === "true";
  });

  const addNotification = useCallback(
    (
      title: string,
      detail: string,
      tone: WorkspaceNotification["tone"] = "info"
    ) => {
      setNotifications((prev) => {
        const entry: WorkspaceNotification = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title,
          detail,
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          read: false,
          tone,
        };
        return [entry, ...prev].slice(0, 12);
      });
    },
    []
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const pushToast = useCallback(
    (type: ToastMessage["type"], text: string) => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev, { id, type, text }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const setCompactDensity = useCallback((compact: boolean) => {
    setCompactDensityState(compact);
    localStorage.setItem(STORAGE_KEYS.compactDensity, String(compact));
  }, []);

  const persistInstallations = useCallback((list: number[]) => {
    setSavedInstallations(list);
    localStorage.setItem(STORAGE_KEYS.installations, JSON.stringify(list));
  }, []);

  const setInstallationId = useCallback(
    (id: number) => {
      if (!Number.isInteger(id) || id <= 0) return;
      setInstallationIdState(id);
      localStorage.setItem(STORAGE_KEYS.installationId, String(id));
      setSavedInstallations((prev) => {
        if (prev.includes(id)) return prev;
        const next = [id, ...prev];
        localStorage.setItem(STORAGE_KEYS.installations, JSON.stringify(next));
        return next;
      });
    },
    []
  );

  const addInstallationId = useCallback(
    (id: number) => {
      if (!Number.isInteger(id) || id <= 0) return;
      if (!savedInstallations.includes(id)) {
        persistInstallations([id, ...savedInstallations]);
      }
      setInstallationId(id);
    },
    [persistInstallations, savedInstallations, setInstallationId]
  );

  const removeInstallationId = useCallback(
    (id: number) => {
      const next = savedInstallations.filter((item) => item !== id);
      persistInstallations(next);
      if (installationId === id) {
        const fallback = next.length > 0 ? next[0] : null;
        setInstallationIdState(fallback);
        if (fallback) {
          localStorage.setItem(STORAGE_KEYS.installationId, String(fallback));
        } else {
          localStorage.removeItem(STORAGE_KEYS.installationId);
          setRepositories([]);
        }
      }
    },
    [installationId, persistInstallations, savedInstallations]
  );

  const refreshHealth = useCallback(async () => {
    const res = await checkHealth();
    setHealth(res);
  }, []);

  const refreshRepositories = useCallback(
    async (overrideId?: number): Promise<boolean> => {
      const targetId = overrideId ?? installationId;
      if (!targetId || !Number.isInteger(targetId) || targetId <= 0) {
        setRepositories([]);
        setReposError(null);
        setAuthStatusChecked(true);
        return false;
      }

      setLoadingRepos(true);
      setReposError(null);
      try {
        const repos = await fetchRepositories(targetId);
        setRepositories(repos);
        setIsAuthenticated(true);
        setAuthError(null);
        setAuthStatusChecked(true);
        addNotification(
          "Repositories synced",
          `Loaded ${repos.length} repositories for installation #${targetId}.`,
          "success"
        );
        return true;
      } catch (error) {
        setRepositories([]);
        const msg = extractApiErrorMessage(
          error,
          "Unable to fetch repositories."
        );
        setReposError(msg);
        if (axios.isAxiosError(error)) {
          const status = error.response?.status;
          if (status === 401) {
            setIsAuthenticated(false);
            setAuthError(msg);
          } else if (status === 403) {
            // User is authenticated (JWT valid), but does not own this installationId
            setIsAuthenticated(true);
            setAuthError(null);
          }
        }
        setAuthStatusChecked(true);
        addNotification("Repository sync failed", msg, "error");
        return false;
      } finally {
        setLoadingRepos(false);
      }
    },
    [addNotification, installationId]
  );

  const clearLocalWorkspaceState = useCallback(() => {
    localStorage.removeItem(STORAGE_KEYS.installationId);
    localStorage.removeItem(STORAGE_KEYS.installations);
    localStorage.removeItem(STORAGE_KEYS.compactDensity);
    setInstallationIdState(null);
    setSavedInstallations([]);
    setRepositories([]);
    setReposError(null);
    setIsAuthenticated(false);
    setAuthError(null);
    setCompactDensityState(false);
    pushToast(
      "info",
      "Local workspace preferences cleared. Note: HTTP-only JWT cookie remains until expiry because no backend logout endpoint exists."
    );
  }, [pushToast]);

  useEffect(() => {
    refreshHealth();
    const timer = setInterval(refreshHealth, 30000);
    return () => clearInterval(timer);
  }, [refreshHealth]);

  useEffect(() => {
    refreshRepositories();
  }, [refreshRepositories]);

  return (
    <AppContext.Provider
      value={{
        installationId,
        savedInstallations,
        setInstallationId,
        addInstallationId,
        removeInstallationId,
        health,
        refreshHealth,
        repositories,
        loadingRepos,
        reposError,
        isAuthenticated,
        authStatusChecked,
        authError,
        refreshRepositories,
        searchQuery,
        setSearchQuery,
        toasts,
        pushToast,
        notifications,
        markAllNotificationsRead,
        clearLocalWorkspaceState,
        compactDensity,
        setCompactDensity,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
