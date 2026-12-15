import { env } from "../config/env.ts";
import { fetchFinnhubNews } from "../integrations/finnhubClient.ts";
import { fetchNewsApiArticles } from "../integrations/newsApiClient.ts";
import { NewsArticle } from "../models/NewsArticle.ts";
import { SentimentScore } from "../models/SentimentScore.ts";
import { StockPrice } from "../models/StockPrice.ts";
import { subtractDays, todayIsoDate } from "../utils/dates.ts";
import { logger } from "../utils/logger.ts";
import { mlClient } from "./mlClient.service.ts";

/**
 * Fetch news articles, score unscored ones with FinBERT, and return distribution & daily trend.
 * @param {string} ticker
 */
export async function getTickerSentiment(ticker: string) {
  const end = todayIsoDate();
  const start = subtractDays(end, 30);

  let fetched: any[] = [];
  if (env.FINNHUB_API_KEY) {
    try {
      fetched = await fetchFinnhubNews(ticker, start, end);
    } catch (err: any) {
      logger.warn({ ticker, err: err.message }, "Finnhub fetch failed");
    }
  }
  if (!fetched.length && env.NEWSAPI_KEY) {
    try {
      fetched = await fetchNewsApiArticles(ticker, start, end);
    } catch (err: any) {
      logger.warn({ ticker, err: err.message }, "NewsAPI fetch failed");
    }
  }

  for (const art of fetched) {
    await NewsArticle.updateOne(
      { ticker, url: art.url },
      { $setOnInsert: art },
      { upsert: true }
    );
  }

  const articles = await NewsArticle.find({ ticker }).sort({ publishedAt: -1 }).limit(100).lean();
  if (!articles.length) {
    return {
      ticker,
      totalArticles: 0,
      distribution: { positive: 0, negative: 0, neutral: 0 },
      coverageWindow: { start: null, end: null, daysWithSentiment: 0 },
      daily: [],
      articles: [],
      notice:
        !env.FINNHUB_API_KEY && !env.NEWSAPI_KEY
          ? "No news API key configured (FINNHUB_API_KEY / NEWSAPI_KEY)."
          : "No recent news articles found for this ticker.",
    };
  }

  const existingScores = await SentimentScore.find({
    articleId: { $in: articles.map((a: any) => a._id) },
  }).lean();
  const scoredByArticleId = new Map(existingScores.map((s: any) => [String(s.articleId), s]));

  const unscored = articles.filter((a: any) => !scoredByArticleId.has(String(a._id)));
  if (unscored.length > 0) {
    const mlRes = await mlClient.analyzeSentiment(
      ticker,
      unscored.map((a: any) => ({
        id: String(a._id),
        published_at: new Date(a.publishedAt).toISOString(),
        headline: a.headline,
        description: a.description || "",
      }))
    );

    for (const scored of mlRes.articles) {
      await SentimentScore.updateOne(
        { articleId: scored.id },
        {
          $set: {
            articleId: scored.id,
            ticker,
            publishedAt: new Date(scored.published_at),
            label: scored.label,
            positive: scored.positive,
            negative: scored.negative,
            neutral: scored.neutral,
            netScore: scored.net_score,
          },
        },
        { upsert: true }
      );
    }
  }

  const allScores = await SentimentScore.find({
    articleId: { $in: articles.map((a: any) => a._id) },
  }).lean();
  const finalScoreMap = new Map(allScores.map((s: any) => [String(s.articleId), s]));

  const distribution = { positive: 0, negative: 0, neutral: 0 };
  const enrichedArticles = articles.map((a: any) => {
    const score = finalScoreMap.get(String(a._id));
    if (score) {
      distribution[score.label as keyof typeof distribution] = (distribution[score.label as keyof typeof distribution] || 0) + 1;
    }
    return {
      id: String(a._id),
      publishedAt: a.publishedAt,
      headline: a.headline,
      source: a.source,
      url: a.url,
      label: score?.label || null,
      positive: score?.positive ?? null,
      negative: score?.negative ?? null,
      neutral: score?.neutral ?? null,
      netScore: score?.netScore ?? null,
    };
  });

  // Compute daily aligned trend using trading dates if available
  const priceDates = await StockPrice.find({ ticker }).sort({ date: 1 }).select("date").lean();
  let daily: any[] = [];
  if (allScores.length > 0 && priceDates.length > 0) {
    const dailyMap = new Map();
    for (const s of allScores) {
      const d = new Date(s.publishedAt).toISOString().slice(0, 10);
      const entry = dailyMap.get(d) || { sum: 0, count: 0 };
      entry.sum += s.netScore;
      entry.count += 1;
      dailyMap.set(d, entry);
    }
    daily = Array.from(dailyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, info]) => ({
        date,
        meanScore: info.sum / info.count,
        articleCount: info.count,
      }));
  }

  return {
    ticker,
    totalArticles: enrichedArticles.length,
    distribution,
    coverageWindow: {
      start: daily.length ? daily[0].date : null,
      end: daily.length ? daily[daily.length - 1].date : null,
      daysWithSentiment: daily.length,
    },
    daily,
    articles: enrichedArticles,
  };
}