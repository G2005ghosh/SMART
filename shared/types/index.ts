export interface StockPriceBar {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  sma20?: number;
  sma50?: number;
  ema12?: number;
  ema26?: number;
  rsi14?: number;
  volatility20?: number;
  dailyPctChange?: number;
  cumulativeReturnPct?: number;
}

export interface StockSummary {
  ticker: string;
  latestPrice: number;
  change: number;
  changePercent: number;
  volume: number;
  high52Week: number;
  low52Week: number;
  source: string;
  latestDate: string;
  indicators: {
    sma20?: number;
    sma50?: number;
    rsi14?: number;
    volatility20?: number;
  };
}

export interface ForecastRequest {
  ticker: string;
  startDate: string;
  endDate: string;
  horizon: number;
  models: string[];
  metric: string;
}

export interface ForecastResponse {
  jobId: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  ticker: string;
  horizon: number;
  modelVersion: string;
  futureDates: string[];
  futureForecasts: Record<string, number[]>;
  testPredictions?: Record<string, { actuals: number[]; predictions: number[] }>;
  confidenceIntervals?: Record<string, { lower: number[]; upper: number[] }>;
  warnings?: string[];
}

export interface SentimentResponse {
  totalArticles: number;
  distribution: {
    positive: number;
    neutral: number;
    negative: number;
  };
  coverageWindow: {
    start: string;
    end: string;
    daysWithSentiment: number;
  };
  articles: Array<{
    id: string;
    headline: string;
    source: string;
    date: string;
    url: string;
    label: 'positive' | 'neutral' | 'negative';
    score: number;
  }>;
  daily: Array<{
    date: string;
    net: number;
    count: number;
  }>;
  notice?: string;
}

export interface ModelComparisonResponse {
  hasResults: boolean;
  bestModel?: string;
  bestValue?: number;
  metric?: string;
  baselineValue?: number;
  beatsBaseline?: boolean;
  modelVersion?: string;
  testWindow?: {
    start: string;
    end: string;
    count: number;
  };
  rows: Array<{
    model: string;
    rmse: number;
    mae: number;
    mape: number;
    isBest?: boolean;
    isBaseline?: boolean;
    beatsBaseline?: boolean;
  }>;
  warnings?: string[];
  sentimentCoverage?: any;
}
