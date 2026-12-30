
import { API_BASE_URL } from "./axios";

export function getGitHubOAuthUrl(): string {
  const baseUrl = API_BASE_URL.replace(/\/+$/, "");
  return `${baseUrl}/api/auth/github`;
}

export function loginWithGitHub(): void {
  window.location.href = getGitHubOAuthUrl();
}
