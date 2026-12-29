import api from "./axios";
import type { Repository } from "../types/github";

export async function fetchRepositories(
  installationId: number
): Promise<Repository[]> {
  const response = await api.get<{
    success: boolean;
    repositories: Repository[];
  }>("/api/github/repos", {
    params: { installationId },
  });
  return response.data.repositories ?? [];
}
