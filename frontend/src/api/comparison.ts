import { apiRequest } from "./client";

export function fetchModelComparison(ticker: string, metric: string = "rmse") {
  return apiRequest(`/compare/${encodeURIComponent(ticker)}?metric=${encodeURIComponent(metric)}`);
}
