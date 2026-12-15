/**
 * Consistent color & label identity for all forecasting models and chart themes across Light and Dark modes.
 */
export interface ModelMetaEntry {
  label: string;
  fullName: string;
  light: string;
  dark: string;
}

export const MODEL_META: Record<string, ModelMetaEntry> = {
  actual: {
    label: "Actual",
    fullName: "Historical Actual Observation",
    light: "#0f172a",
    dark: "#f8fafc",
  },
  lstm: {
    label: "LSTM",
    fullName: "Long Short-Term Memory",
    light: "#2563eb",
    dark: "#38bdf8",
  },
  gru: {
    label: "GRU",
    fullName: "Gated Recurrent Unit",
    light: "#059669",
    dark: "#34d399",
  },
  arima: {
    label: "ARIMA",
    fullName: "AutoRegressive Integrated Moving Average",
    light: "#d97706",
    dark: "#fbbf24",
  },
  arimax: {
    label: "ARIMAX",
    fullName: "ARIMA with Lagged Sentiment",
    light: "#e11d48",
    dark: "#fb7185",
  },
  naive_baseline: {
    label: "Naive Baseline",
    fullName: "Random Walk (Tomorrow = Today)",
    light: "#64748b",
    dark: "#94a3b8",
  },
};

function normalizeModelKey(modelKey: string | null | undefined): string {
  const key = typeof modelKey === "string" ? modelKey.trim().toLowerCase() : "";
  if (key === "naive") return "naive_baseline";
  return key;
}

/**
 * Resolve human-readable label for a forecasting model or baseline key.
 */
export function getModelLabel(modelKey: string | null | undefined): string {
  const normalized = normalizeModelKey(modelKey);
  if (!normalized) return "—";
  return MODEL_META[normalized]?.label || String(modelKey).toUpperCase();
}

/**
 * Resolve model stroke/fill color for the active theme.
 */
export function getModelColor(modelKey: string | null | undefined, isDark: boolean): string {
  const entry = MODEL_META[normalizeModelKey(modelKey)];
  if (!entry) return isDark ? "#818cf8" : "#4f46e5";
  return isDark ? entry.dark : entry.light;
}

/**
 * Shared Recharts theme palette for axes, grids, crosshairs, indicators, and tooltips.
 */
export function getChartTheme(isDark: boolean) {
  return {
    grid: isDark ? "rgba(148, 163, 184, 0.14)" : "rgba(15, 23, 42, 0.08)",
    axis: isDark ? "#94a3b8" : "#64748b",
    actual: isDark ? "#f8fafc" : "#0f172a",
    primary: isDark ? "#22d3ee" : "#2563eb",
    sma20: isDark ? "#38bdf8" : "#2563eb",
    sma50: isDark ? "#fbbf24" : "#d97706",
    ema12: isDark ? "#34d399" : "#059669",
    ema26: isDark ? "#c084fc" : "#7c3aed",
    macd: isDark ? "#22d3ee" : "#2563eb",
    macdSignal: isDark ? "#fbbf24" : "#d97706",
    positive: isDark ? "#34d399" : "#059669",
    negative: isDark ? "#fb7185" : "#e11d48",
    indigo: isDark ? "#818cf8" : "#4f46e5",
    volume: isDark ? "#334155" : "#cbd5e1",
    crosshair: isDark ? "rgba(148, 163, 184, 0.45)" : "rgba(71, 85, 105, 0.4)",
    forecastArea: isDark ? "#22d3ee" : "#2563eb",
    forecastStroke: isDark ? "#38bdf8" : "#3b82f6",
    tooltipBg: isDark ? "#0c1322" : "#ffffff",
    tooltipBorder: isDark ? "rgba(148, 163, 184, 0.22)" : "rgba(15, 23, 42, 0.12)",
    tooltipText: isDark ? "#f1f5f9" : "#0f172a",
  };
}
