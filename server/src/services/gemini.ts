
import "dotenv/config";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import logger from "../config/logger.js";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  throw new Error("GEMINI_API_KEY is missing from .env");
}

const gemini = new ChatGoogleGenerativeAI({
  model: "gemini-3.5-flash-lite",
  apiKey,
  temperature: 0,
  maxRetries: 3
});

export const handleGeminiError = (error: unknown): string => {
  const message =
    error instanceof Error ? error.message : String(error);

  const status =
    typeof error === "object" &&
    error !== null &&
    "status" in error
      ? (error as { status?: number }).status
      : undefined;

  if (status === 429) {
    logger.error({ status }, "Gemini API rate limit exceeded");
    return "AI service is temporarily busy. Please try again later.";
  }

  if (status === 401 || status === 403) {
    logger.error({ status }, "Gemini API authentication failed");
    return "AI service configuration error.";
  }

  if (status === 503 || status === 502) {
    logger.error({ status }, "Gemini API is temporarily unavailable");
    return "AI service is temporarily unavailable. Please try again later.";
  }

  logger.error({ error: message }, "Gemini API request failed");

  return "Failed to generate AI response. Please try again later.";
};

export default gemini;
