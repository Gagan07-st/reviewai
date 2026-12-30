
import "dotenv/config";
import { Redis } from "ioredis";
import logger from "./logger.js";

const redisUrl = process.env.REDIS_URL;

if (!redisUrl) {
  throw new Error("REDIS_URL is missing from environment variables.");
}

const redisConnection = new Redis(redisUrl, {
  maxRetriesPerRequest: null,
  enableReadyCheck: true,
  retryStrategy(times) {
    if (times > 10) {
      logger.error("Redis maximum reconnection attempts reached.");
      return null;
    }

    const delay = Math.min(times * 500, 5000);

    logger.warn(
      { attempt: times, delay },
      "Retrying Redis connection"
    );

    return delay;
  },
});

redisConnection.on("connect", () => {
  logger.info("Redis TCP connection established");
});

redisConnection.on("ready", () => {
  logger.info("Redis connection ready");
});

redisConnection.on("error", (error) => {
  logger.error(
    {
      message: error.message,
      name: error.name,
      code: (error as NodeJS.ErrnoException).code,
    },
    "Redis connection error"
  );
});
redisConnection.on("close", () => {
  logger.warn("Redis connection closed");
});

redisConnection.on("reconnecting", () => {
  logger.warn("Redis reconnecting");
});

export default redisConnection;
