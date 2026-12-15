import axios from "axios";
import { env } from "../config/env.ts";

export interface NewsApiArticle {
  ticker: string;
  publishedAt: string;
  headline: string;
  description: string;
  source: string;
  url: string;
}

/**
 * Fallback news client using NewsAPI.
 * @param {string} ticker
 * @param {string} fromDate - YYYY-MM-DD
 * @param {string} toDate - YYYY-MM-DD
 * @returns {Promise<NewsApiArticle[]>}
 */
export async function fetchNewsApiArticles(ticker: string, fromDate: string, toDate: string): Promise<NewsApiArticle[]> {
  if (!env.NEWSAPI_KEY) {
    return [];
  }
  const query = ticker.split(".")[0];
  const response = await axios.get("https://newsapi.org/v2/everything", {
    params: {
      q: query,
      from: fromDate,
      to: toDate,
      language: "en",
      sortBy: "publishedAt",
      pageSize: 50,
      apiKey: env.NEWSAPI_KEY,
    },
    timeout: 10000,
  });

  const articles = response.data?.articles;
  if (!Array.isArray(articles)) {
    return [];
  }

  return articles
    .filter((item: any) => item.title && item.url && item.publishedAt)
    .map((item: any) => ({
      ticker: ticker.toUpperCase(),
      publishedAt: new Date(item.publishedAt).toISOString(),
      headline: item.title,
      description: item.description || "",
      source: item.source?.name || "NewsAPI",
      url: item.url,
    }));
}