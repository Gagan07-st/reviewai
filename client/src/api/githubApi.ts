import axios from "axios";
import api from "./axios";
import type { HealthResponse } from "../types/github";

export { fetchRepositories } from "./repositoryApi";
export { fetchPullRequests, fetchPullRequestFiles } from "./pullRequestApi";

export async function checkHealth(): Promise<HealthResponse> {
  try {
    const response = await api.get<HealthResponse>("/health", {
      timeout: 5000,
    });
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.data) {
      return error.response.data as HealthResponse;
    }
    return {
      success: false,
      status: "offline",
      services: { database: "unknown" },
    };
  }
}
