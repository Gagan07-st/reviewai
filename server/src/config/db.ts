
import mongoose from "mongoose";
import logger from "./logger.js";
import dns from "dns";

dns.setServers(["1.1.1.1", "8.8.8.8"]);
const connectDB = async (): Promise<void> => {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error("MONGODB_URI is missing from environment variables.");
  }

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    });

    logger.info("MongoDB connected successfully");
  } catch (error) {
    logger.error(
      {
        error: error instanceof Error ? error.message : String(error),
      },
      "MongoDB connection failed"
    );

    throw error;
  }
};

// Connection event monitoring
mongoose.connection.on("disconnected", () => {
  logger.warn("MongoDB disconnected");
});

mongoose.connection.on("reconnected", () => {
  logger.info("MongoDB reconnected");
});

mongoose.connection.on("error", (error) => {
  logger.error(
    { error: error.message },
    "MongoDB connection error"
  );
});

export default connectDB;
