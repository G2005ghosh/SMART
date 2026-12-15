import mongoose, { Document, Schema } from "mongoose";

export interface IForecastRun extends Document {
  ticker: string;
  startDate: string;
  endDate: string;
  horizon: number;
  models: string[];
  metric: "mae" | "rmse" | "mape";
  status: "queued" | "running" | "completed" | "failed";
  mlJobId?: string | null;
  modelVersion: string;
  testWindow?: {
    start?: string;
    end?: string;
    count?: number;
  };
  futureDates: string[];
  testPredictions: Record<string, any>;
  futureForecasts: Record<string, any>;
  modelMetadata: Record<string, any>;
  sentimentCoverage: Record<string, any>;
  selection: Record<string, any>;
  warnings: string[];
  error?: string | null;
}

const forecastRunSchema = new Schema<IForecastRun>(
  {
    ticker: { type: String, required: true, uppercase: true, trim: true, index: true },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    horizon: { type: Number, required: true },
    models: [{ type: String }],
    metric: { type: String, enum: ["mae", "rmse", "mape"], default: "rmse" },
    status: {
      type: String,
      enum: ["queued", "running", "completed", "failed"],
      default: "queued",
      index: true,
    },
    mlJobId: { type: String, default: null },
    modelVersion: { type: String, default: "0.1.0" },
    testWindow: {
      start: String,
      end: String,
      count: Number,
    },
    futureDates: [{ type: String }],
    testPredictions: { type: Schema.Types.Mixed, default: {} },
    futureForecasts: { type: Schema.Types.Mixed, default: {} },
    modelMetadata: { type: Schema.Types.Mixed, default: {} },
    sentimentCoverage: { type: Schema.Types.Mixed, default: {} },
    selection: { type: Schema.Types.Mixed, default: {} },
    warnings: [{ type: String }],
    error: { type: String, default: null },
  },
  { timestamps: true }
);

forecastRunSchema.index({ ticker: 1, status: 1, createdAt: -1 });

export const ForecastRun = mongoose.model<IForecastRun>("ForecastRun", forecastRunSchema);