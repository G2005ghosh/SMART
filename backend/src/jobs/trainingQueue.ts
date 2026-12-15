import { Queue, Worker, Job } from "bullmq";
import { env } from "../config/env.ts";
import { logger } from "../utils/logger.ts";
import { ForecastRun } from "../models/ForecastRun.ts";
import { ModelMetric } from "../models/ModelMetric.ts";
import { mlClient } from "../services/mlClient.service.ts";
import { getStockHistory } from "../services/marketData.service.ts";
import { SentimentScore } from "../models/SentimentScore.ts";
import { NewsArticle } from "../models/NewsArticle.ts";

const redisConnection = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  password: env.REDIS_PASSWORD || undefined,
  maxRetriesPerRequest: 1,
  retryStrategy: (times: number): number | null =>
    times > 3 ? null : Math.min(times * 500, 2000),
};

export const trainingQueue = new Queue("training", {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 1000,
    },
    removeOnComplete: 100,
    removeOnFail: 50,
  },
});

/**
 * Add a training job to the queue.
 */
export async function addTrainingJob(data: {
  ticker: string;
  startDate: string;
  endDate: string;
  horizon: number;
  models: string[];
  metric: string;
  runId: string;
}) {
  const job = await trainingQueue.add("train", data);
  return job;
}

/**
 * Get job status from queue.
 */
export async function getQueueJobStatus(jobId: string) {
  const job = await trainingQueue.getJob(jobId);
  if (!job) return null;
  return {
    id: job.id,
    name: job.name,
    data: job.data,
    progress: job.progress,
    status: await job.getState(),
    returnValue: job.returnvalue,
    failedReason: job.failedReason,
    attemptsMade: job.attemptsMade,
  };
}

/**
 * Worker to process training jobs.
 * This should be started as a separate process in production.
 */
export function startTrainingWorker() {
  const worker = new Worker(
    "training",
    async (job: Job) => {
      const { ticker, startDate, endDate, horizon, models, metric, runId } = job.data;

      if (!runId) {
        throw new Error("Job ID is required");
      }

      logger.info({ runId, ticker, models }, "Starting training job");

      try {
        // Update status to running
        await ForecastRun.findByIdAndUpdate(runId, { status: "running" });

        // Fetch price data
        const history = await getStockHistory(ticker, startDate, endDate);
        const priceRows = history.prices.map((p: any) => ({
          date: p.date,
          open: p.open,
          high: p.high,
          low: p.low,
          close: p.close,
          adj_close: p.adjClose,
          volume: p.volume,
        }));

        // Fetch sentiment data if ARIMAX is requested
        let articleRows: any[] = [];
        if (models.includes("arimax")) {
          const scores = await SentimentScore.find({ ticker }).sort({ publishedAt: 1 }).lean();
          if (scores.length > 0) {
            articleRows = scores.map((s: any) => ({
              published_at: new Date(s.publishedAt).toISOString(),
              label: s.label,
              positive: s.positive,
              negative: s.negative,
              net_score: s.netScore,
            }));
          } else {
            const articles = await NewsArticle.find({ ticker }).lean();
            articleRows = articles.map((a: any) => ({
              published_at: new Date(a.publishedAt).toISOString(),
              label: "neutral",
              positive: 0,
              negative: 0,
              net_score: 0,
            }));
          }
        }

        // Start training in ML service
        const mlRes = await mlClient.startTraining({
          ticker,
          start_date: startDate,
          end_date: endDate,
          models,
          horizon,
          metric,
          prices: priceRows,
          articles: articleRows,
        });

        // Update run with ML job ID
        await ForecastRun.findByIdAndUpdate(runId, { mlJobId: mlRes.job_id });

        // Poll for completion
        let attempts = 0;
        const maxAttempts = 180;

        while (attempts < maxAttempts) {
          attempts += 1;
          await job.updateProgress(Math.min(Math.floor((attempts / maxAttempts) * 100), 99));

          const mlStatus = await mlClient.getTrainingStatus(mlRes.job_id);

          if (mlStatus.status === "running" || mlStatus.status === "queued") {
            await ForecastRun.findByIdAndUpdate(runId, { status: mlStatus.status });
            await new Promise((r) => setTimeout(r, 2000));
            continue;
          }

          if (mlStatus.status === "failed") {
            await ForecastRun.findByIdAndUpdate(runId, {
              status: "failed",
              error: mlStatus.error || "ML training job failed.",
            });
            throw new Error(`ML training failed: ${mlStatus.error}`);
          }

          if (mlStatus.status === "completed" && mlStatus.result) {
            const res = mlStatus.result;
            const run = await ForecastRun.findByIdAndUpdate(
              runId,
              {
                status: "completed",
                modelVersion: res.model_version,
                testWindow: res.test_window,
                futureDates: res.future_dates,
                testPredictions: res.test_predictions,
                futureForecasts: res.future_forecasts,
                modelMetadata: res.model_metadata,
                sentimentCoverage: res.sentiment_coverage,
                selection: res.selection,
                warnings: res.warnings || [],
              },
              { new: true }
            );

            if (run && Array.isArray(res.metrics)) {
              for (const m of res.metrics) {
                await ModelMetric.updateOne(
                  { runId: run._id, modelName: m.model },
                  {
                    $set: {
                      runId: run._id,
                      ticker: run.ticker,
                      modelName: m.model,
                      mae: m.mae,
                      rmse: m.rmse,
                      mape: m.mape,
                      excludedMapeRows: m.excluded_mape_rows ?? 0,
                      nSamples: m.n_samples ?? 0,
                      testStart: m.test_start,
                      testEnd: m.test_end,
                    },
                  },
                  { upsert: true }
                );
              }
            }

            return { status: "completed", runId: String(run?._id) };
          }

          await new Promise((r) => setTimeout(r, 2000));
        }

        // Timeout
        await ForecastRun.findByIdAndUpdate(runId, {
          status: "failed",
          error: "Training job timed out while polling ML service.",
        });
        throw new Error("Training job timed out");
      } catch (err) {
        logger.error({ runId, err: err instanceof Error ? err.message : String(err) }, "Training job failed");
        await ForecastRun.findByIdAndUpdate(runId, {
          status: "failed",
          error: err instanceof Error ? err.message : String(err),
        });
        throw err;
      }
    },
    {
      connection: redisConnection,
      concurrency: 1,
    }
  );

  worker.on("completed", (job) => {
    logger.info({ jobId: job.id }, "Training job completed");
  });

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err: err.message }, "Training job failed");
  });

  worker.on("error", (err) => {
    logger.error({ err: err.message }, "Worker error");
  });

  return worker;
}

/**
 * Graceful shutdown
 */
export async function shutdownTrainingQueue() {
  await trainingQueue.close();
  logger.info("Training queue closed");
}