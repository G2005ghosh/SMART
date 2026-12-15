import { apiRequest } from "./client";

export interface PredictionPayload {
  ticker: string;
  startDate: string;
  endDate: string;
  horizon: number;
  models: string[];
  metric?: string;
}

export function startPredictionJob(payload: PredictionPayload) {
  return apiRequest("/predict", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function fetchPredictionJob(jobId: string) {
  return apiRequest(`/predict/${encodeURIComponent(jobId)}`);
}
