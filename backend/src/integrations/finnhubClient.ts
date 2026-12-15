import axios from "axios";
import { env } from "../config/env.ts";

export interface FinnhubArticle {
  ticker: string;
  publishedAt: string;
  headline: string;
  description: string;
  source: string;
  url: string;
}

/**
 * Fetch company news from Finnhub.
 * @param {string} ticker
 * @param {string} fromDate - YYYY-MM-DD
 * @param {string} toDate - YYYY-MM-DD
 * @returns {Promise<FinnhubArticle[]>}
 */
export async function fetchFinnhubNews(ticker: string, fromDate: string, toDate: string): Promise<FinnhubArticle[]> {
  if (!env.FINNHUB_API_KEY) {
    return [];
  }
  const cleanSymbol = ticker.split(".")[0];
  const response = await axios.get("https://finnhub.io/api/v1/company-news", {
    params: {
      symbol: cleanSymbol,
      from: fromDate,
      to: toDate,
      token: env.FINNHUB_API_KEY,
    },
    timeout: 10000,
  });

  if (!Array.isArray(response.data)) {
    return [];
  }

  return response.data
    .filter((item: any) => item.headline && item.url && item.datetime)
    .map((item: any) => ({
      ticker: ticker.toUpperCase(),
      publishedAt: new Date(item.datetime * 1000).toISOString(),
      headline: item.headline,
      description: item.summary || "",
      source: item.source || "Finnhub",
      url: item.url,
    }));
}