import promClient from "prom-client";

// Create a Registry which registers the metrics
const register = new promClient.Registry();

// Default metrics (process, heap, etc.) - registerNodeMetrics with a delay
promClient.collectDefaultMetrics({ register, delay: 5 });

/**
 * HTTP request duration histogram
 * Includes request_id label for tracing correlation with Loki/Tempo
 */
export const httpRequestDurationMs = new promClient.Histogram({
  name: "http_request_duration_ms",
  help: "Duration of HTTP requests in ms",
  labelNames: ["method", "route", "code"],
  buckets: [10, 50, 100, 200, 300, 500, 1000, 2000, 5000],
});

/**
 * Active requests counter
 */
export const httpRequestsInProgress = new promClient.Counter({
  name: "http_requests_in_progress",
  help: "Number of HTTP requests currently in progress",
  labelNames: ["method", "route"],
});

/**
 * Custom application metrics
 */

// Forecast runs status - using Gauge (GaugeVec does not exist in prom-client)
export const forecastRunStatus = new promClient.Gauge({
  name: "forecast_run_status",
  help: "Status of forecast runs by model type",
  registers: [register],
});

// Model metrics - using Gauge (GaugeVec does not exist in prom-client)
export const modelMetrics = new promClient.Gauge({
  name: "model_metrics_mape",
  help: "Model MAPE scores by model type",
  registers: [register],
});

// Redis cache hits/misses
export const redisCacheHits = new promClient.Counter({
  name: "redis_cache_hits_total",
  help: "Total number of Redis cache hits",
  registers: [register],
});

export const redisCacheMisses = new promClient.Counter({
  name: "redis_cache_misses_total",
  help: "Total number of Redis cache misses",
  registers: [register],
});

/**
 * Register custom metrics with the Prometheus registry
 */
export function initMetrics(app: any) {
  register.registerMetric(httpRequestDurationMs);
  register.registerMetric(httpRequestsInProgress);

  // Add metrics endpoint
  app.get("/metrics", async (_req: any, res: any) => {
    try {
      res.set("Content-Type", register.contentType);
      res.end(await register.metrics());
    } catch (err) {
      res.status(500).end(err);
    }
  });
}