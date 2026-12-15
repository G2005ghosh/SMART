import { app } from "./app.ts";
import { connectDB, disconnectDB } from "./config/db.ts";
import { env } from "./config/env.ts";
import { logger } from "./utils/logger.ts";
import { startTrainingWorker } from "./jobs/trainingQueue.ts";

async function start() {
  await connectDB(env.MONGODB_URI);
  const server = app.listen(env.BACKEND_PORT, () => {
    logger.info({ port: env.BACKEND_PORT }, "SMART backend listening");
    startTrainingWorker();
  });

  const shutdown = (signal: string) => {
    logger.info({ signal }, "Shutting down SMART backend");
    server.close(async () => {
      try {
        await disconnectDB();
      } catch (err: any) {
        logger.error({ err: err.message }, "Error disconnecting from MongoDB");
      } finally {
        process.exit(0);
      }
    });
  };

  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));
}

start().catch((err: any) => {
  logger.error({ err: err.message }, "Failed to start SMART backend");
  process.exit(1);
});