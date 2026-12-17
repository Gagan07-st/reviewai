
import type { Request, Response, NextFunction } from "express";
import logger from "../config/logger.js";

interface APIError extends Error {
  status?: number;
  statusCode?: number;
}

const errorMiddleware = (
  error: APIError,
  req: Request,
  res: Response,
  _next: NextFunction
) => {
  const statusCode =
    error.statusCode ||
    error.status ||
    500;

  logger.error(
    {
      error: error.message,
      statusCode,
      method: req.method,
      path: req.originalUrl,
      stack: error.stack,
    },
    "Request failed"
  );

  if (res.headersSent) {
    return;
  }

  const message =
    statusCode === 500
      ? "Internal server error"
      : error.message;

  return res.status(statusCode).json({
    success: false,
    message,
  });
};

export default errorMiddleware;
