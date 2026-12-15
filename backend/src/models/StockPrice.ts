import mongoose, { Document, Schema } from "mongoose";

export interface IStockPrice extends Document {
  ticker: string;
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  adjClose: number;
  volume: number;
  logReturn?: number | null;
  sma20?: number | null;
  sma50?: number | null;
  rsi14?: number | null;
  volatility20?: number | null;
  createdAt: Date;
  updatedAt: Date;
}

const stockPriceSchema = new Schema<IStockPrice>(
  {
    ticker: { type: String, required: true, uppercase: true, trim: true },
    date: { type: String, required: true },
    open: { type: Number, required: true },
    high: { type: Number, required: true },
    low: { type: Number, required: true },
    close: { type: Number, required: true },
    adjClose: { type: Number, required: true },
    volume: { type: Number, required: true, default: 0 },
    logReturn: { type: Number, default: null },
    sma20: { type: Number, default: null },
    sma50: { type: Number, default: null },
    rsi14: { type: Number, default: null },
    volatility20: { type: Number, default: null },
  },
  { timestamps: true }
);

stockPriceSchema.index({ ticker: 1, date: 1 }, { unique: true });

export const StockPrice = mongoose.model<IStockPrice>("StockPrice", stockPriceSchema);