import { ModelMetric } from "./ModelMetric";

/**
 * Compute Exponential Moving Average (EMA) over a numeric series.
 * Returns `null` before `period - 1` (or when insufficient contiguous finite bars exist).
 */
export function computeEMA(values: (number | null | undefined)[], period: number): (number | null)[] {
  if (!Array.isArray(values)) return [];
  if (!Number.isInteger(period) || period < 1) {
    return values.map(() => null);
  }
  if (values.length < period) {
    return values.map(() => null);
  }

  const out: (number | null)[] = new Array(values.length).fill(null);
  const k = 2 / (period + 1);
  let prevEma: number | null = null;
  let windowSum = 0;
  let windowCount = 0;

  for (let i = 0; i < values.length; i += 1) {
    const val = values[i];
    if (typeof val !== "number" || !Number.isFinite(val)) {
      prevEma = null;
      windowSum = 0;
      windowCount = 0;
      continue;
    }

    if (prevEma === null) {
      windowSum += val;
      windowCount += 1;
      if (windowCount === period) {
        prevEma = windowSum / period;
        out[i] = prevEma;
      }
    } else {
      prevEma = val * k + (prevEma as number) * (1 - k);
      out[i] = prevEma;
    }
  }

  return out;
}

/**
 * Compute MACD (Moving Average Convergence Divergence) over closing prices.
 * Returns `{ macd, signal, histogram }[]` with `null` where insufficient bars exist.
 */
export function computeMACD(
  closes: (number | null | undefined)[],
  fast: number = 12,
  slow: number = 26,
  signal: number = 9
) {
  if (!Array.isArray(closes) || closes.length === 0) return [];

  const emaFast = computeEMA(closes, fast);
  const emaSlow = computeEMA(closes, slow);

  const macdLine = closes.map((_, i) => {
    const f = emaFast[i];
    const s = emaSlow[i];
    return f !== null && s !== null ? f - s : null;
  });

  const signalLine = computeEMA(macdLine, signal);

  return closes.map((_, i) => {
    const m = macdLine[i];
    const s = signalLine[i];
    const h = m !== null && s !== null ? m - s : null;
    return { macd: m, signal: s, histogram: h };
  });
}

/**
 * Compute bar-over-bar daily percentage change strictly from closing prices.
 */
export function computeDailyPctChange(closes: (number | null | undefined)[]): (number | null)[] {
  if (!Array.isArray(closes) || closes.length === 0) return [];

  const out: (number | null)[] = new Array(closes.length).fill(null);
  for (let i = 1; i < closes.length; i += 1) {
    const prev = closes[i - 1];
    const curr = closes[i];
    if (
      typeof prev === "number" &&
      Number.isFinite(prev) &&
      prev !== 0 &&
      typeof curr === "number" &&
      Number.isFinite(curr)
    ) {
      out[i] = ((curr - prev) / prev) * 100;
    }
  }
  return out;
}

/**
 * Compute cumulative percentage return relative to the first valid close in the series.
 * Returns both the overall period return `total` (`number | null`) and the per-bar `series`.
 */
export function computeCumulativeReturnPct(closes: (number | null | undefined)[]) {
  if (!Array.isArray(closes) || closes.length === 0) {
    return { total: null, series: [] as (number | null)[] };
  }

  const base = closes[0];
  if (typeof base !== "number" || !Number.isFinite(base) || base === 0) {
    return { total: null, series: closes.map(() => null) };
  }

  let lastValid: number | null = null;
  const series = closes.map((c) => {
    if (typeof c === "number" && Number.isFinite(c)) {
      const pct = ((c - base) / base) * 100;
      lastValid = pct;
      return pct;
    }
    return null;
  });

  return { total: lastValid, series };
}

/**
 * Enrich OHLCV price bars with deterministic EMA(12/26), MACD(12,26,9),
 * daily percentage change, and cumulative return percentage without mutating input objects.
 */
export function enrichPriceSeries(prices: any[]) {
  if (!Array.isArray(prices) || prices.length === 0) return [];

  const closes = prices.map((bar) =>
    typeof bar?.close === "number" && Number.isFinite(bar.close) ? bar.close : null
  );

  const ema12 = computeEMA(closes, 12);
  const ema26 = computeEMA(closes, 26);
  const macd = computeMACD(closes, 12, 26, 9);
  const dailyPctChange = computeDailyPctChange(closes);
  const { series: cumulativeReturnPct } = computeCumulativeReturnPct(closes);

  return prices.map((bar, i) => ({
    ...bar,
    ema12: ema12[i],
    ema26: ema26[i],
    macd: macd[i].macd,
    macdSignal: macd[i].signal,
    macdHistogram: macd[i].histogram,
    dailyPctChange: dailyPctChange[i],
    cumulativeReturnPct: cumulativeReturnPct[i],
  }));
}

/**
 * Compute residual forecast errors (`actual - predicted` and `absError`) for points where both values are finite.
 */
export function computeResiduals(actuals: any[], predictions: any[]) {
  if (!Array.isArray(actuals) || !Array.isArray(predictions)) return [];
  const len = Math.min(actuals.length, predictions.length);
  const residuals = [];

  for (let i = 0; i < len; i += 1) {
    const actual = actuals[i];
    const predicted = predictions[i];
    if (
      typeof actual === "number" &&
      Number.isFinite(actual) &&
      typeof predicted === "number" &&
      Number.isFinite(predicted)
    ) {
      const error = actual - predicted;
      residuals.push({
        actual,
        predicted,
        error,
        absError: Math.abs(error),
      });
    }
  }

  return residuals;
}
