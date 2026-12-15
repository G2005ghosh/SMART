import { ForecastRun } from "../models/ForecastRun.ts";
import { ModelMetric } from "../models/ModelMetric.ts";

/**
 * Build comparison table for the latest completed forecast run of a ticker.
 * @param {string} ticker
 * @param {"mae"|"rmse"|"mape"} [metric="rmse"]
 */
export async function getModelComparison(ticker: string, metric: "mae" | "rmse" | "mape" = "rmse") {
  const latestRun = await ForecastRun.findOne({ ticker, status: "completed" })
    .sort({ createdAt: -1 })
    .lean();

  if (!latestRun) {
    return {
      ticker,
      hasResults: false,
      metric,
      bestModel: null,
      beatsBaseline: false,
      testWindow: null,
      rows: [],
      sentimentCoverage: null,
    };
  }

  const rows = await ModelMetric.find({ runId: latestRun._id }).lean();
  const baseline = rows.find((r: any) => r.modelName === "naive_baseline") || null;
  const candidates = rows.filter(
    (r: any) => r.modelName !== "naive_baseline" && r[metric] !== null && r[metric] !== undefined
  );

  let bestModel: string | null = null;
  let bestValue: number | null = null;
  if (candidates.length > 0) {
    const sorted = [...candidates].sort((a: any, b: any) => a[metric] - b[metric]);
    bestModel = sorted[0].modelName;
    bestValue = sorted[0][metric] ?? null;
  }

  const baselineValue: number | null = baseline ? (baseline[metric] ?? null) : null;
  const beatsBaseline =
    bestValue !== null && baselineValue !== null && bestValue < baselineValue;

  return {
    ticker,
    hasResults: true,
    runId: String(latestRun._id),
    metric,
    bestModel,
    beatsBaseline,
    baselineValue,
    bestValue,
    testWindow: latestRun.testWindow,
    modelVersion: latestRun.modelVersion,
    sentimentCoverage: latestRun.sentimentCoverage || null,
    warnings: latestRun.warnings || [],
    rows: rows.map((r: any) => ({
      model: r.modelName,
      mae: r.mae,
      rmse: r.rmse,
      mape: r.mape,
      excludedMapeRows: r.excludedMapeRows,
      nSamples: r.nSamples,
      testStart: r.testStart,
      testEnd: r.testEnd,
      isBaseline: r.modelName === "naive_baseline",
      isBest: r.modelName === bestModel,
    })),
  };
}