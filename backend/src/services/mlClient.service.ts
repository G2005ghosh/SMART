import axios, { AxiosRequestConfig } from "axios";
import { env } from "../config/env.ts";
import { ApiError } from "../middleware/errorHandler.ts";

const http = axios.create({
  baseURL: env.ML_SERVICE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
    "X-Internal-Token": env.INTERNAL_API_TOKEN,
  },
});

function formatDetail(detail: any): string {
  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        if (typeof item === "string") return item;
        if (item && typeof item === "object") {
          const loc = Array.isArray(item.loc) ? item.loc.join(".") : "";
          const msg = item.msg || JSON.stringify(item);
          return loc ? `${loc}: ${msg}` : msg;
        }
        return String(item);
      })
      .join("; ");
  }
  if (detail && typeof detail === "object") {
    return JSON.stringify(detail);
  }
  return detail;
}

function mapUpstreamError(err: any): ApiError {
  const status = err?.response?.status;
  const isTimeout =
    err?.code === "ECONNABORTED" ||
    err?.code === "ETIMEDOUT" ||
    status === 504 ||
    (typeof err?.message === "string" && err.message.toLowerCase().includes("timeout"));

  if (isTimeout) {
    return new ApiError(504, "ML service request timed out.", "ML_SERVICE_TIMEOUT");
  }
  if (status === 503 || !err?.response) {
    return new ApiError(503, "ML service is unavailable.", "ML_SERVICE_UNAVAILABLE");
  }
  return new ApiError(502, "ML service returned an upstream error.", "ML_SERVICE_BAD_GATEWAY");
}

async function requestWithRetry(config: AxiosRequestConfig, retries = 1): Promise<any> {
  let lastError: any;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const res = await http.request(config);
      return res.data;
    } catch (err: any) {
      lastError = err;
      const status = err.response?.status;
      if (status && status < 500) {
        const msg =
          err.response?.data?.error?.message ||
          formatDetail(err.response?.data?.detail) ||
          err.message;
        throw new ApiError(status, msg, err.response?.data?.error?.code || "ML_CLIENT_ERROR");
      }
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
      }
    }
  }
  throw mapUpstreamError(lastError);
}

export const mlClient = {
  /** Check ML service health. */
  async health() {
    return requestWithRetry({ method: "GET", url: "/internal/health" }, 0);
  },

  /** Search tickers via ML service. */
  async searchTickers(query: string) {
    return requestWithRetry({
      method: "GET",
      url: "/internal/prices/search",
      params: { q: query },
    });
  },

  /** Fetch cleaned OHLCV + indicators from ML service. */
  async getPrices(ticker: string, startDate: string, endDate: string) {
    return requestWithRetry({
      method: "GET",
      url: "/internal/prices",
      params: { ticker, start_date: startDate, end_date: endDate },
      timeout: 30000,
    });
  },

  /** Score articles with FinBERT and align daily sentiment. */
  async analyzeSentiment(ticker: string, articles: any[], tradingDates: string[] = []) {
    return requestWithRetry({
      method: "POST",
      url: "/internal/sentiment",
      data: { ticker, articles, trading_dates: tradingDates },
      timeout: 60000,
    });
  },

  /** Start a background training job in the ML service. */
  async startTraining(payload: any) {
    return requestWithRetry(
      {
        method: "POST",
        url: "/internal/train",
        data: payload,
        timeout: 20000,
      },
      0
    );
  },

  /** Poll training job status and results from the ML service. */
  async getTrainingStatus(jobId: string) {
    return requestWithRetry({
      method: "GET",
      url: `/internal/train/${jobId}`,
      timeout: 15000,
    });
  },
};