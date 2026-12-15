import mongoose, { Document, Schema } from "mongoose";

export interface IModelMetric extends Document {
  runId: mongoose.Types.ObjectId;
  ticker: string;
  modelName: string;
  mae: number;
  rmse: number;
  mape?: number | null;
  excludedMapeRows: number;
  nSamples: number;
  testStart: string;
  testEnd: string;
}

const modelMetricSchema = new Schema<IModelMetric>(
  {
    runId: {
      type: Schema.Types.ObjectId,
      ref: "ForecastRun",
      required: true,
      index: true,
    },
    ticker: { type: String, required: true, uppercase: true, trim: true, index: true },
    modelName: { type: String, required: true },
    mae: { type: Number, required: true },
    rmse: { type: Number, required: true },
    mape: { type: Number, default: null },
    excludedMapeRows: { type: Number, default: 0 },
    nSamples: { type: Number, default: 0 },
    testStart: { type: String, required: true },
    testEnd: { type: String, required: true },
  },
  { timestamps: true }
);

modelMetricSchema.index({ runId: 1, modelName: 1 }, { unique: true });

export const ModelMetric = mongoose.model<IModelMetric>("ModelMetric", modelMetricSchema);