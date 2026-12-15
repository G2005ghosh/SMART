import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.ts";
import { errorHandler } from "./middleware/errorHandler.ts";
import { notFound } from "./middleware/notFound.ts";
import { requestIdMiddleware, withRequestId, generateRequestId } from "./utils/logger.ts";
import apiRouter from "./routes/index.ts";
import { initSwagger } from "./config/swagger.ts";
import { initMetrics } from "./metrics/prometheus.metrics.ts";
import { securityHeaders, globalRateLimiter } from "./middleware/security.ts";
import { withCache } from "./middleware/redisCache.ts";

/**
 * Create and configure the Express application.
 */
export function createApp() {
  const app = express();

  const allowedOrigins = env.CORS_ORIGINS.split(",").map((o) => o.trim()).filter(Boolean);
  app.use(helmet());

  // Security headers (CSP, HSTS, X-Frame-Options, etc.)
  app.use(securityHeaders);

  // Global rate limiter - stricter than endpoint-specific limiters
  app.use(globalRateLimiter);

  app.use(
    cors({
      origin: allowedOrigins.length ? allowedOrigins : false,
    })
  );

  // Parse JSON request bodies
  app.use(express.json({ limit: "2mb" }));

  // Request ID middleware for end-to-end log tracing (Loki/Tempo)
  app.use(withRequestId);

  // Prometheus metrics middleware - must be before route handlers
  initMetrics(app);

  app.use("/api/v1", apiRouter);
  initSwagger(app);
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

export const app = createApp();