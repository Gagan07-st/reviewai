import axios, { AxiosError } from "axios";
import type { ApiErrorResponse } from "../types/github";

export const API_BASE_URL = (
  import.meta.env.VITE_BACKEND_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 20000,
  headers: {
    "Content-Type": "application/json",
  },
});

export function extractApiErrorMessage(
  error: unknown,
  fallback = "Unable to complete request."
): string {
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<ApiErrorResponse>;
    const serverMessage = axiosErr.response?.data?.message;
    if (serverMessage && typeof serverMessage === "string") {
      return serverMessage;
    }
    if (axiosErr.code === "ERR_NETWORK") {
      return `Cannot reach backend server at ${API_BASE_URL}. Please ensure the server is running.`;
    }
    return axiosErr.message || fallback;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    return Promise.reject(error);
  }
);

export default api;
