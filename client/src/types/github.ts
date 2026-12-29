export interface HealthResponse {
  success: boolean;
  status: "healthy" | "unhealthy" | "offline";
  services: {
    database: "connected" | "disconnected" | "unknown";
  };
  uptime?: number;
  timestamp?: string;
}

export interface AuthUser {
  githubId: number;
  username: string;
  avatarUrl?: string;
  installationIds: number[];
}

export interface GitHubOwner {
  login: string;
  avatar_url?: string;
  html_url?: string;
}

export interface Repository {
  id: number;
  name: string;
  full_name: string;
  private: boolean;
  html_url: string;
  description: string | null;
  language: string | null;
  stargazers_count?: number;
  forks_count?: number;
  open_issues_count?: number;
  default_branch?: string;
  updated_at?: string;
  pushed_at?: string;
  visibility?: "public" | "private" | "internal";
  owner: GitHubOwner;
}

export interface PullRequestLabel {
  id: number;
  name: string;
  color: string;
}

export interface PullRequest {
  id: number;
  number: number;
  title: string;
  state: "open" | "closed";
  html_url: string;
  draft?: boolean;
  body?: string | null;
  created_at: string;
  updated_at: string;
  user: GitHubOwner | null;
  head: {
    ref: string;
    sha: string;
  };
  base: {
    ref: string;
  };
  labels?: PullRequestLabel[];
}

export interface PullRequestFile {
  sha: string;
  filename: string;
  status:
    | "added"
    | "removed"
    | "modified"
    | "renamed"
    | "copied"
    | "changed"
    | "unchanged";
  additions: number;
  deletions: number;
  changes: number;
  patch?: string;
  blob_url?: string;
}

export interface ApiErrorResponse {
  success?: boolean;
  message?: string;
  errors?: Array<{ path?: string; message?: string }>;
}
