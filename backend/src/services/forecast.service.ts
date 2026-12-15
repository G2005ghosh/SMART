import { ForecastRun } from "../models/ForecastRun.ts";
import { ModelMetric } from "../models/ModelMetric.ts";
import { NewsArticle } from "../models/NewsArticle.ts";
import { SentimentScore } from "../models/SentimentScore.ts";
import { addTrainingJob } from "../jobs/trainingQueue.ts";
import { getStockHistory } from "./marketData.service.ts";

export interface PredictionParams {
  ticker: string;
  startDate: string;
  endDate: string;
  horizon: number;
  models: string[];
  metric: string;
}

export interface PredictionRunResult {
  jobId: string;
  ticker: string;
  status: string;
  cached: boolean;
}

/**
 * Start or return a cached training/forecast run.
 */
export async function startPredictionRun(params: PredictionParams): Promise<PredictionRunResult> {
  const { ticker, startDate, endDate, horizon, models, metric } = params;

  const existing = await ForecastRun.findOne({
    ticker,
    startDate,
    endDate,
    horizon,
    metric,
    status: "completed",
    models: { $all: models, $size: models.length },
  })
    .sort({ createdAt: -1 })
    .lean();

  if (existing) {
    return {
      jobId: String(existing._id),
      ticker,
      status: existing.status,
      cached: true,
    };
  }

  // Create run record first
  const run = await ForecastRun.create({
    ticker,
    startDate,
    endDate,
    horizon,
    models,
    metric,
    status: "queued",
  });

  // Add to BullMQ queue - pass the MongoDB runId so the worker can find this run.
  const job = await addTrainingJob({
    ticker,
    startDate,
    endDate,
    horizon,
    models,
    metric,
    runId: String(run._id),
  });

  // Update run with BullMQ job ID (used for ML service tracking)
  run.mlJobId = job.id;
  await run.save();

  return {
    jobId: String(run._id),
    ticker,
    status: "queued",
    cached: false,
  };
}

/**
 * Fetch prediction job status and results.
 */
export async function getPredictionRun(jobId: string) {
  const run = await ForecastRun.findById(jobId).lean();
  if (!run) {
    return null;
  }
  const metrics = await ModelMetric.find({ runId: run._id }).lean();
  return {
    ...run,
    jobId: String(run._id),
    metrics,
  };
}