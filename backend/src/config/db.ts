import mongoose from "mongoose";
import { logger } from "../utils/logger.ts";

let listenersRegistered = false;

/**
 * Connect to MongoDB via Mongoose with timeouts and connection lifecycle listeners.
 * @param {string} uri
 */
export async function connectDB(uri: string) {
  mongoose.set("strictQuery", true);

  if (!listenersRegistered) {
    mongoose.connection.on("error", (err) => {
      logger.error({ err: err.message }, "MongoDB connection error");
    });
    mongoose.connection.on("disconnected", () => {
      logger.warn("MongoDB disconnected");
    });
    listenersRegistered = true;
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  });
  logger.info("Connected to MongoDB");
}

/**
 * Disconnect from MongoDB gracefully.
 */
export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    logger.info("Disconnected from MongoDB");
  }
}