import { createClient } from "redis";
import { NextFunction, Request, Response } from "express";
import { logger } from "../utils/logger.ts";

const cacheClient = createClient({
  host: process.env.REDIS_HOST || "localhost",
  port: Number(process.env.REDIS_PORT) || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
  lazyConnect: true,
});

cacheClient.on("error", (err) => logger.warn({ err: err.message }, "Redis cache client error"));

/**
 * Cache key generator for API routes.
 */
function generateCacheKey(req: Request): string {
  const { method, originalUrl } = req;
  // Include query parameters in the cache key
  const queryString = new URLSearchParams(originalUrl.split("?")[1] || "").toString();
  return `${method}:${originalUrl.split("?")[0]}:${queryString}`;
}

/**
 * Redis cache middleware.
 * Caches GET responses for specified TTL (default: 300 seconds = 5 minutes).
 *
 * Usage: router.get('/', withCache(300), handler)
 *
 * @param ttlSeconds TTL in seconds (default: 300)
 */
export function withCache(ttlSeconds: number = 300) {
  return async (req: Request, res: Response, next: NextFunction) => {
    // Only cache GET requests
    if (req.method !== "GET") {
      return next();
    }

    try {
      const key = generateCacheKey(req);
      const cacheTtl = ttlSeconds * 1000;

      // Try to get cached response
      const cached = await cacheClient.get(key);
      if (cached) {
        logger.debug({ key }, "Cache hit");
        return res.json(JSON.parse(cached));
      }

      // Override res.json to cache the response after it's sent
      const originalJson = res.json.bind(res);
      res.json = async (body: any) => {
        try {
          await cacheClient.set(key, JSON.stringify(body), "EX", ttlSeconds / 1000);
        } catch (cacheErr) {
          logger.debug({ err: cacheErr instanceof Error ? cacheErr.message : String(cacheErr) }, "Cache set failed");
        }
        return originalJson(body);
      };

      next();
    } catch (err) {
      // Continue without cache if Redis is unavailable
      logger.debug({ err: err instanceof Error ? err.message : String(err) }, "Redis cache unavailable");
      next();
    }
  };
}

export { cacheClient };
export { generateCacheKey };
