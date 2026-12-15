import { apiRequest } from "./client";

export interface StockBar {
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
}

export interface StockHistoryResponse {
  ticker: string;
  prices: StockBar[];
  cleaning_report: any;
}

export function searchStocks(query: string) {
  return apiRequest(`/stocks/search?q=${encodeURIComponent(query)}`);
}

export function fetchStockHistory(ticker: string, start?: string, end?: string): Promise<StockHistoryResponse> {
  const params = new URLSearchParams();
  if (start) params.set("start", start);
  if (end) params.set("end", end);
  return apiRequest(`/stocks/${encodeURIComponent(ticker)}/history?${params.toString()}`);
}

export function fetchStockSummary(ticker: string) {
  return apiRequest(`/stocks/${encodeURIComponent(ticker)}/summary`);
}
