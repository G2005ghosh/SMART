import mongoose, { Document, Schema } from "mongoose";

export interface ISentimentScore extends Document {
  articleId: mongoose.Types.ObjectId;
  ticker: string;
  publishedAt: Date;
  label: "positive" | "negative" | "neutral";
  positive: number;
  negative: number;
  neutral: number;
  netScore: number;
}

const sentimentScoreSchema = new Schema<ISentimentScore>(
  {
    articleId: {
      type: Schema.Types.ObjectId,
      ref: "NewsArticle",
      required: true,
      unique: true,
    },
    ticker: { type: String, required: true, uppercase: true, trim: true, index: true },
    publishedAt: { type: Date, required: true },
    label: { type: String, enum: ["positive", "negative", "neutral"], required: true },
    positive: { type: Number, required: true },
    negative: { type: Number, required: true },
    neutral: { type: Number, required: true },
    netScore: { type: Number, required: true },
  },
  { timestamps: true }
);

sentimentScoreSchema.index({ ticker: 1, publishedAt: 1 });

export const SentimentScore = mongoose.model<ISentimentScore>("SentimentScore", sentimentScoreSchema);