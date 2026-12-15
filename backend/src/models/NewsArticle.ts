import mongoose, { Document, Schema } from "mongoose";

export interface INewsArticle extends Document {
  ticker: string;
  publishedAt: Date;
  headline: string;
  description: string;
  source: string;
  url: string;
}

const newsArticleSchema = new Schema<INewsArticle>(
  {
    ticker: { type: String, required: true, uppercase: true, trim: true, index: true },
    publishedAt: { type: Date, required: true, index: true },
    headline: { type: String, required: true },
    description: { type: String, default: "" },
    source: { type: String, default: "" },
    url: { type: String, required: true },
  },
  { timestamps: true }
);

newsArticleSchema.index({ ticker: 1, url: 1 }, { unique: true });

export const NewsArticle = mongoose.model<INewsArticle>("NewsArticle", newsArticleSchema);