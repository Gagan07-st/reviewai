
import { rateLimit } from "express-rate-limit";
import logger from "../config/logger.js";

const rateLimitMiddleware = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,

  handler: (req, res) => {
    logger.warn(
      {
        ip: req.ip,
        path: req.originalUrl,
        method: req.method,
      },
      "API rate limit exceeded"
    );

    res.status(429).json({
      success: false,
      message: "Too many requests. Please try again later.",
    });
  },
});

export default rateLimitMiddleware;
