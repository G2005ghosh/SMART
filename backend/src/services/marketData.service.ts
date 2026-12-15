import { env } from "../config/env.ts";
import { StockPrice } from "../models/StockPrice.ts";
import { isCacheFresh, subtractDays, todayIsoDate } from "../utils/dates.ts";
import { logger } from "../utils/logger.ts";
import { mlClient } from "./mlClient.service.ts";

/**
 * Search tickers by company name or symbol.
 * @param {string} query
 */
export async function searchStocks(query: string) {
  return mlClient.searchTickers(query);
}

/**
 * Return cleaned OHLCV history + indicators from MongoDB cache or ML service.
 * @param {string} ticker
 * @param {string} [startDate]
 * @param {string} [endDate]
 */
export async function getStockHistory(ticker: string, startDate?: string, endDate?: string) {
  const end = endDate || todayIsoDate();
  const start = startDate || subtractDays(end, 365);

  const cached = await StockPrice.find({
    ticker,
    date: { $gte: start, $lte: end },
  })
    .sort({ date: 1 })
    .lean();

  const latestCached = cached.length ? cached[cached.length - 1] : null;
  if (cached.length >= 20 && isCacheFresh(latestCached?.updatedAt, env.CACHE_TTL_HOURS)) {
    return {
      ticker,
      startDate: start,
      endDate: end,
      source: "cache",
      prices: cached,
    };
  }

  try {
    const mlRes = await mlClient.getPrices(ticker, start, end);
    const ops = mlRes.prices.map((bar: any) => ({
      updateOne: {
        filter: { ticker, date: bar.date },
        update: {
          $set: {
            ticker,
            date: bar.date,
            open: bar.open,
            high: bar.high,
            low: bar.low,
            close: bar.close,
            adjClose: bar.adj_close,
            volume: bar.volume,
            logReturn: bar.log_return,
            sma20: bar.sma_20,
            sma50: bar.sma_50,
            rsi14: bar.rsi_14,
            volatility20: bar.volatility_20,
          },
        },
        upsert: true,
      },
    }));

    if (ops.length > 0) {
      await StockPrice.bulkWrite(ops, { ordered: false });
    }

    const stored = await StockPrice.find({
      ticker,
      date: { $gte: start, $lte: end },
    })
      .sort({ date: 1 })
      .lean();

    return {
      ticker,
      startDate: start,
      endDate: end,
      source: "live",
      cleaningReport: mlRes.cleaning_report,
      prices: stored,
    };
  } catch (err: any) {
    if (cached.length > 0) {
      logger.warn({ ticker, err: err.message }, "Serving stale cached prices after ML fetch failure");
      return {
        ticker,
        startDate: start,
        endDate: end,
        source: "stale_cache",
        prices: cached,
      };
    }
    throw err;
  }
}

/**
 * Return summary metrics (latest price, daily change, 52-week range) for a ticker.
 * @param {string} ticker
 */
export async function getStockSummary(ticker: string) {
  const end = todayIsoDate();
  const start = subtractDays(end, 365);
  const history = await getStockHistory(ticker, start, end);
  const prices = history.prices;

  if (!prices.length) {
    return {
      ticker,
      latestPrice: null,
      change: null,
      changePercent: null,
      high52Week: null,
      low52Week: null,
      latestDate: null,
      indicators: {},
      source: history.source,
    };
  }

  const latest = prices[prices.length - 1];
  const prev = prices.length > 1 ? prices[prices.length - 2] : latest;
  const change = latest.close - prev.close;
  const changePercent = prev.close ? (change / prev.close) * 100 : 0;
  const high52Week = Math.max(...prices.map((p: any) => p.high));
  const low52Week = Math.min(...prices.map((p: any) => p.low));

  return {
    ticker,
    latestPrice: latest.close,
    change,
    changePercent,
    high52Week,
    low52Week,
    latestDate: latest.date,
    volume: latest.volume,
    indicators: {
      sma20: latest.sma20,
      sma50: latest.sma50,
      rsi14: latest.rsi14,
      volatility20: latest.volatility20,
    },
    source: history.source,
  };
}