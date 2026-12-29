import { API_BASE_URL } from "./axios";

export function getGitHubOAuthUrl(): string {
  return `${API_BASE_URL}/api/auth/github`;
}

export function loginWithGitHub(): void {
  window.location.href = getGitHubOAuthUrl();
}
