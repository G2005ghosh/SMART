import { apiRequest } from "./client";

export function fetchTickerSentiment(ticker: string) {
  return apiRequest(`/sentiment/${encodeURIComponent(ticker)}`);
}
