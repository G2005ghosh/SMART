import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const AppStoreContext = createContext(null);

const PREFS_KEY = "smart-prefs";
const THEME_KEY = "smart-theme";

const TICKER_REGEX = /^[A-Za-z0-9.\-^=]{1,20}$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const JOB_ID_REGEX = /^[a-fA-F0-9]{24}$/;

const DEFAULT_MODELS = ["lstm", "gru", "arima", "arimax"];
const DEFAULT_INDICATORS = ["sma20", "sma50"];

const VALID_METRICS = new Set(["mae", "rmse", "mape"]);
const VALID_MODELS = new Set(["lstm", "gru", "arima", "arimax"]);
const VALID_VIZ_MODELS = new Set(["lstm", "gru", "arima", "arimax", "naive_baseline"]);
const VALID_CHART_TYPES = new Set(["line", "candlestick", "ohlc"]);
const VALID_INDICATORS = new Set(["sma20", "sma50", "ema12", "ema26"]);
const VALID_ANALYSIS_VIEWS = new Set(["chart", "table"]);
const VALID_ANALYSIS_SUB_TABS = new Set(["rsi", "macd", "volatility"]);
const VALID_SENTIMENT_LABELS = new Set(["all", "positive", "neutral", "negative"]);
const VALID_SENTIMENT_VIEWS = new Set(["cards", "table"]);

function defaultDates() {
  const end = new Date();
  const start = new Date();
  start.setFullYear(end.getFullYear() - 2);
  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  };
}

function isValidIsoDate(value) {
  if (typeof value !== "string" || !ISO_DATE_REGEX.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function isValidTicker(value) {
  return typeof value === "string" && TICKER_REGEX.test(value.trim());
}

function isValidJobId(value) {
  return typeof value === "string" && JOB_ID_REGEX.test(value.trim());
}

function parseBoolParam(raw) {
  if (raw === "1" || raw === "true") return true;
  if (raw === "0" || raw === "false") return false;
  return null;
}

function parseModelList(raw, validSet) {
  if (typeof raw !== "string") return null;
  const items = raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter((s) => validSet.has(s));
  const unique = [...new Set(items)];
  return unique.length > 0 ? unique : null;
}

function sanitizeStoredChartPrefs(raw) {
  const defaults = {
    chartType: "line",
    showVolume: true,
    indicators: [...DEFAULT_INDICATORS],
  };
  if (!raw || typeof raw !== "object") return defaults;

  const chartType = VALID_CHART_TYPES.has(raw.chartType) ? raw.chartType : defaults.chartType;
  const showVolume = typeof raw.showVolume === "boolean" ? raw.showVolume : defaults.showVolume;
  let indicators = defaults.indicators;
  if (Array.isArray(raw.indicators)) {
    const filtered = [...new Set(raw.indicators.filter((x) => VALID_INDICATORS.has(x)))];
    indicators = filtered;
  }
  return { chartType, showVolume, indicators };
}

function sanitizeStoredSentimentFilters(raw) {
  const defaults = { label: "all", query: "", viewMode: "cards" };
  if (!raw || typeof raw !== "object") return defaults;

  const label = VALID_SENTIMENT_LABELS.has(raw.label) ? raw.label : defaults.label;
  const query = typeof raw.query === "string" ? raw.query.slice(0, 100) : defaults.query;
  const viewMode = VALID_SENTIMENT_VIEWS.has(raw.viewMode) ? raw.viewMode : defaults.viewMode;
  return { label, query, viewMode };
}

function resolveDatePair(qStart, qEnd, fallbackStart, fallbackEnd) {
  const hasQStart = qStart !== null && qStart !== undefined;
  const hasQEnd = qEnd !== null && qEnd !== undefined;

  if (hasQStart && hasQEnd) {
    if (isValidIsoDate(qStart) && isValidIsoDate(qEnd) && qStart < qEnd) {
      return { startDate: qStart, endDate: qEnd };
    }
    return { startDate: fallbackStart, endDate: fallbackEnd };
  }

  if (hasQStart) {
    if (isValidIsoDate(qStart) && qStart < fallbackEnd) {
      return { startDate: qStart, endDate: fallbackEnd };
    }
    return { startDate: fallbackStart, endDate: fallbackEnd };
  }

  if (hasQEnd) {
    if (isValidIsoDate(qEnd) && fallbackStart < qEnd) {
      return { startDate: fallbackStart, endDate: qEnd };
    }
    return { startDate: fallbackStart, endDate: fallbackEnd };
  }

  return { startDate: fallbackStart, endDate: fallbackEnd };
}

function readStoredPrefs(defaults) {
  let stored = {};
  try {
    const raw = window.localStorage?.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        stored = parsed;
      }
    }
  } catch {
    stored = {};
  }

  const ticker = isValidTicker(stored.ticker) ? stored.ticker.trim().toUpperCase() : "AAPL";

  const storedDatesValid =
    isValidIsoDate(stored.startDate) &&
    isValidIsoDate(stored.endDate) &&
    stored.startDate < stored.endDate;

  const startDate = storedDatesValid ? stored.startDate : defaults.startDate;
  const endDate = storedDatesValid ? stored.endDate : defaults.endDate;

  let selectedModels = [...DEFAULT_MODELS];
  if (Array.isArray(stored.selectedModels)) {
    const filtered = [
      ...new Set(
        stored.selectedModels
          .map((m) => (typeof m === "string" ? m.trim().toLowerCase() : ""))
          .filter((m) => VALID_MODELS.has(m))
      ),
    ];
    if (filtered.length > 0) selectedModels = filtered;
  }

  const storedHorizon = Number(stored.horizon);
  const horizon =
    Number.isInteger(storedHorizon) && storedHorizon >= 1 && storedHorizon <= 60
      ? storedHorizon
      : 7;

  const metric = VALID_METRICS.has(stored.metric) ? stored.metric : "rmse";
  const chartPrefs = sanitizeStoredChartPrefs(stored.chartPrefs);
  const analysisView = VALID_ANALYSIS_VIEWS.has(stored.analysisView)
    ? stored.analysisView
    : "chart";
  const analysisSubTab = VALID_ANALYSIS_SUB_TABS.has(stored.analysisSubTab)
    ? stored.analysisSubTab
    : "rsi";
  const sentimentFilters = sanitizeStoredSentimentFilters(stored.sentimentFilters);

  let vizVisibleModels = null;
  if (Array.isArray(stored.vizVisibleModels)) {
    const filtered = [
      ...new Set(
        stored.vizVisibleModels
          .map((m) => (typeof m === "string" ? m.trim().toLowerCase() : ""))
          .filter((m) => VALID_VIZ_MODELS.has(m))
      ),
    ];
    vizVisibleModels = filtered;
  }

  const activeJobId = isValidJobId(stored.activeJobId) ? stored.activeJobId.trim() : null;
  const sidebarCollapsed = typeof stored.sidebarCollapsed === "boolean" ? stored.sidebarCollapsed : false;

  return {
    ticker,
    startDate,
    endDate,
    selectedModels,
    horizon,
    metric,
    chartPrefs,
    analysisView,
    analysisSubTab,
    sentimentFilters,
    vizVisibleModels,
    activeJobId,
    sidebarCollapsed,
  };
}

function applyUrlOverrides(params, fallback, options = { fromPopState: false }) {
  if (!params) return fallback;

  const qTicker = params.get("ticker");
  const ticker =
    qTicker !== null && isValidTicker(qTicker) ? qTicker.trim().toUpperCase() : fallback.ticker;

  const { startDate, endDate } = resolveDatePair(
    params.get("start"),
    params.get("end"),
    fallback.startDate,
    fallback.endDate
  );

  const qModels = params.get("models");
  const parsedModels = qModels !== null ? parseModelList(qModels, VALID_MODELS) : null;
  const selectedModels = parsedModels || fallback.selectedModels;

  const rawHorizon = params.get("horizon");
  let horizon = fallback.horizon;
  if (rawHorizon !== null && rawHorizon.trim() !== "") {
    const num = Number(rawHorizon);
    if (Number.isInteger(num) && num >= 1 && num <= 60) {
      horizon = num;
    }
  }

  const qMetric = params.get("metric")?.trim().toLowerCase();
  const metric = qMetric && VALID_METRICS.has(qMetric) ? qMetric : fallback.metric;

  const qChart = params.get("chart")?.trim().toLowerCase();
  const chartType =
    qChart && VALID_CHART_TYPES.has(qChart) ? qChart : fallback.chartPrefs.chartType;

  const qVol = parseBoolParam(params.get("vol"));
  const showVolume = qVol !== null ? qVol : fallback.chartPrefs.showVolume;

  let indicators = fallback.chartPrefs.indicators;
  if (params.has("ind")) {
    const rawInd = params.get("ind") || "";
    if (rawInd.trim() === "") {
      indicators = [];
    } else {
      const parsedInd = parseModelList(rawInd, VALID_INDICATORS);
      if (parsedInd) indicators = parsedInd;
    }
  }

  const qAView = params.get("aView")?.trim().toLowerCase();
  const analysisView =
    qAView && VALID_ANALYSIS_VIEWS.has(qAView) ? qAView : fallback.analysisView;

  const qATab = params.get("aTab")?.trim().toLowerCase();
  const analysisSubTab =
    qATab && VALID_ANALYSIS_SUB_TABS.has(qATab) ? qATab : fallback.analysisSubTab;

  const qSLabel = params.get("sLabel")?.trim().toLowerCase();
  const sLabel =
    qSLabel && VALID_SENTIMENT_LABELS.has(qSLabel) ? qSLabel : fallback.sentimentFilters.label;

  const qSView = params.get("sView")?.trim().toLowerCase();
  const sView =
    qSView && VALID_SENTIMENT_VIEWS.has(qSView) ? qSView : fallback.sentimentFilters.viewMode;

  let sQuery = fallback.sentimentFilters.query;
  if (params.has("sQuery")) {
    sQuery = (params.get("sQuery") || "").slice(0, 100);
  } else if (options.fromPopState) {
    sQuery = "";
  }

  let vizVisibleModels = fallback.vizVisibleModels;
  if (params.has("vizModels")) {
    const rawViz = params.get("vizModels") || "";
    if (rawViz.trim() === "") {
      vizVisibleModels = [];
    } else {
      const parsedViz = parseModelList(rawViz, VALID_VIZ_MODELS);
      if (parsedViz) vizVisibleModels = parsedViz;
    }
  } else if (options.fromPopState) {
    vizVisibleModels = null;
  }

  let activeJobId = fallback.activeJobId;
  if (params.has("jobId")) {
    const qJob = params.get("jobId");
    if (isValidJobId(qJob)) {
      activeJobId = qJob.trim();
    } else {
      activeJobId = null;
    }
  } else if (options.fromPopState) {
    activeJobId = null;
  }

  // Cross-ticker guard: if URL changed ticker relative to stored prefs and URL didn't specify a jobId, clear activeJobId
  if (!params.has("jobId") && ticker !== fallback.ticker) {
    activeJobId = null;
  }

  return {
    ticker,
    startDate,
    endDate,
    selectedModels,
    horizon,
    metric,
    chartPrefs: { chartType, showVolume, indicators },
    analysisView,
    analysisSubTab,
    sentimentFilters: { label: sLabel, query: sQuery, viewMode: sView },
    vizVisibleModels,
    activeJobId,
    sidebarCollapsed: fallback.sidebarCollapsed,
  };
}

function getInitialPrefs(defaults) {
  const storedPrefs = readStoredPrefs(defaults);
  let params = null;
  try {
    params = new URLSearchParams(window.location.search);
  } catch {
    params = null;
  }
  return applyUrlOverrides(params, storedPrefs, { fromPopState: false });
}

function getInitialTheme() {
  try {
    const stored = window.localStorage?.getItem(THEME_KEY);
    if (stored === "light" || stored === "dark") return stored;
    // Default to the old light theme; OS dark preference no longer forces the black screen.
  } catch {
    // ignore storage errors in restricted environments
  }
  return "light";
}

function serializeSearchString(state, currentSearch = "") {
  const params = new URLSearchParams(currentSearch);
  params.set("ticker", state.ticker);
  params.set("start", state.startDate);
  params.set("end", state.endDate);
  params.set("models", state.selectedModels.join(","));
  params.set("horizon", String(state.horizon));
  params.set("metric", state.metric);
  params.set("chart", state.chartPrefs.chartType);
  params.set("vol", state.chartPrefs.showVolume ? "1" : "0");
  params.set("ind", state.chartPrefs.indicators.join(","));
  params.set("aView", state.analysisView);
  params.set("aTab", state.analysisSubTab);
  params.set("sLabel", state.sentimentFilters.label);
  params.set("sView", state.sentimentFilters.viewMode);

  if (state.sentimentFilters.query) {
    params.set("sQuery", state.sentimentFilters.query);
  } else {
    params.delete("sQuery");
  }

  if (Array.isArray(state.vizVisibleModels)) {
    params.set("vizModels", state.vizVisibleModels.join(","));
  } else {
    params.delete("vizModels");
  }

  if (state.activeJobId) {
    params.set("jobId", state.activeJobId);
  } else {
    params.delete("jobId");
  }

  const str = params.toString();
  return str ? `?${str}` : "";
}

/**
 * Global state provider for ticker, date range, models, horizon, chart/panel prefs, theme, and transient market status.
 * Persists shareable preferences to localStorage (smart-prefs) and URL query parameters with strict validation.
 */
export function AppStoreProvider({ children }) {
  const defaults = useMemo(() => defaultDates(), []);
  const [initial] = useState(() => getInitialPrefs(defaults));

  const [ticker, setTickerState] = useState(initial.ticker);
  const [startDate, setStartDateState] = useState(initial.startDate);
  const [endDate, setEndDateState] = useState(initial.endDate);
  const [selectedModels, setSelectedModelsState] = useState(initial.selectedModels);
  const [horizon, setHorizonState] = useState(initial.horizon);
  const [metric, setMetricState] = useState(initial.metric);
  const [chartPrefs, setChartPrefsState] = useState(initial.chartPrefs);
  const [analysisView, setAnalysisViewState] = useState(initial.analysisView);
  const [analysisSubTab, setAnalysisSubTabState] = useState(initial.analysisSubTab);
  const [sentimentFilters, setSentimentFiltersState] = useState(initial.sentimentFilters);
  const [vizVisibleModels, setVizVisibleModelsState] = useState(initial.vizVisibleModels);
  const [activeJobId, setActiveJobIdState] = useState(initial.activeJobId);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(initial.sidebarCollapsed);
  const [theme, setTheme] = useState(getInitialTheme);
  // Transient refresh counter: bump to force every page's fetch effect to re-run.
  const [refreshKey, setRefreshKeyState] = useState(0);
  const requestRefresh = useCallback(() => setRefreshKeyState((prev) => prev + 1), []);

  // Transient-only status (never persisted to smart-prefs or URL)
  const [marketDataStatus, setMarketDataStatusState] = useState({
    source: null,
    updatedAt: null,
    activeJobStatus: null,
  });

  const isRestoringFromPopStateRef = useRef(false);
  const tickerRef = useRef(ticker);
  tickerRef.current = ticker;
  const startDateRef = useRef(startDate);
  startDateRef.current = startDate;
  const endDateRef = useRef(endDate);
  endDateRef.current = endDate;

  const persistedSnapshot = useMemo(
    () => ({
      ticker,
      startDate,
      endDate,
      selectedModels,
      horizon,
      metric,
      chartPrefs,
      analysisView,
      analysisSubTab,
      sentimentFilters,
      vizVisibleModels,
      activeJobId,
      sidebarCollapsed,
    }),
    [
      ticker,
      startDate,
      endDate,
      selectedModels,
      horizon,
      metric,
      chartPrefs,
      analysisView,
      analysisSubTab,
      sentimentFilters,
      vizVisibleModels,
      activeJobId,
      sidebarCollapsed,
    ]
  );

  const snapshotRef = useRef(persistedSnapshot);
  snapshotRef.current = persistedSnapshot;

  const setTicker = useCallback((nextOrUpdater) => {
    const raw =
      typeof nextOrUpdater === "function" ? nextOrUpdater(tickerRef.current) : nextOrUpdater;
    if (!isValidTicker(raw)) return;
    const normalized = raw.trim().toUpperCase();
    if (normalized !== tickerRef.current) {
      setActiveJobIdState(null);
      setMarketDataStatusState((prev) => ({ ...prev, activeJobStatus: null }));
    }
    setTickerState(normalized);
  }, []);

  const setStartDate = useCallback((nextOrUpdater) => {
    setStartDateState((prev) => {
      const next = typeof nextOrUpdater === "function" ? nextOrUpdater(prev) : nextOrUpdater;
      if (!isValidIsoDate(next) || next >= endDateRef.current) return prev;
      return next;
    });
  }, []);

  const setEndDate = useCallback((nextOrUpdater) => {
    setEndDateState((prev) => {
      const next = typeof nextOrUpdater === "function" ? nextOrUpdater(prev) : nextOrUpdater;
      if (!isValidIsoDate(next) || next <= startDateRef.current) return prev;
      return next;
    });
  }, []);

  const setDateRange = useCallback((nextStart, nextEnd) => {
    if (!isValidIsoDate(nextStart) || !isValidIsoDate(nextEnd) || nextStart >= nextEnd) {
      return;
    }
    setStartDateState(nextStart);
    setEndDateState(nextEnd);
  }, []);

  const setSelectedModels = useCallback((nextOrUpdater) => {
    setSelectedModelsState((prev) => {
      const raw = typeof nextOrUpdater === "function" ? nextOrUpdater(prev) : nextOrUpdater;
      if (!Array.isArray(raw)) return prev;
      const filtered = [
        ...new Set(
          raw
            .map((m) => (typeof m === "string" ? m.trim().toLowerCase() : ""))
            .filter((m) => VALID_MODELS.has(m))
        ),
      ];
      return filtered.length > 0 ? filtered : prev;
    });
  }, []);

  const setHorizon = useCallback((nextOrUpdater) => {
    setHorizonState((prev) => {
      const raw = typeof nextOrUpdater === "function" ? nextOrUpdater(prev) : nextOrUpdater;
      const num = Number(raw);
      return Number.isInteger(num) && num >= 1 && num <= 60 ? num : prev;
    });
  }, []);

  const setMetric = useCallback((nextOrUpdater) => {
    setMetricState((prev) => {
      const raw = typeof nextOrUpdater === "function" ? nextOrUpdater(prev) : nextOrUpdater;
      const normalized = typeof raw === "string" ? raw.trim().toLowerCase() : "";
      return VALID_METRICS.has(normalized) ? normalized : prev;
    });
  }, []);

  const setChartPrefs = useCallback((nextOrUpdater) => {
    setChartPrefsState((prev) => {
      const raw = typeof nextOrUpdater === "function" ? nextOrUpdater(prev) : nextOrUpdater;
      if (!raw || typeof raw !== "object") return prev;
      const merged = { ...prev, ...raw };
      return sanitizeStoredChartPrefs(merged);
    });
  }, []);

  const setAnalysisView = useCallback((nextOrUpdater) => {
    setAnalysisViewState((prev) => {
      const raw = typeof nextOrUpdater === "function" ? nextOrUpdater(prev) : nextOrUpdater;
      const normalized = typeof raw === "string" ? raw.trim().toLowerCase() : "";
      return VALID_ANALYSIS_VIEWS.has(normalized) ? normalized : prev;
    });
  }, []);

  const setAnalysisSubTab = useCallback((nextOrUpdater) => {
    setAnalysisSubTabState((prev) => {
      const raw = typeof nextOrUpdater === "function" ? nextOrUpdater(prev) : nextOrUpdater;
      const normalized = typeof raw === "string" ? raw.trim().toLowerCase() : "";
      return VALID_ANALYSIS_SUB_TABS.has(normalized) ? normalized : prev;
    });
  }, []);

  const setSentimentFilters = useCallback((nextOrUpdater) => {
    setSentimentFiltersState((prev) => {
      const raw = typeof nextOrUpdater === "function" ? nextOrUpdater(prev) : nextOrUpdater;
      if (!raw || typeof raw !== "object") return prev;
      return sanitizeStoredSentimentFilters({ ...prev, ...raw });
    });
  }, []);

  const setVizVisibleModels = useCallback((nextOrUpdater) => {
    setVizVisibleModelsState((prev) => {
      const raw = typeof nextOrUpdater === "function" ? nextOrUpdater(prev) : nextOrUpdater;
      if (raw === null) return null;
      if (!Array.isArray(raw)) return prev;
      return [
        ...new Set(
          raw
            .map((m) => (typeof m === "string" ? m.trim().toLowerCase() : ""))
            .filter((m) => VALID_VIZ_MODELS.has(m))
        ),
      ];
    });
  }, []);

  const setActiveJobId = useCallback((nextOrUpdater) => {
    setActiveJobIdState((prev) => {
      const raw = typeof nextOrUpdater === "function" ? nextOrUpdater(prev) : nextOrUpdater;
      if (raw === null || raw === undefined || raw === "") return null;
      return isValidJobId(raw) ? raw.trim() : prev;
    });
  }, []);

  const setMarketDataStatus = useCallback((nextOrUpdater) => {
    setMarketDataStatusState((prev) => {
      if (typeof nextOrUpdater === "function") {
        const res = nextOrUpdater(prev);
        return res && typeof res === "object" ? res : prev;
      }
      if (!nextOrUpdater || typeof nextOrUpdater !== "object") return prev;
      return { ...prev, ...nextOrUpdater };
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  // Theme DOM + localStorage synchronization
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    try {
      window.localStorage?.setItem(THEME_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Persist preferences to localStorage and synchronize URL query string
  useEffect(() => {
    try {
      window.localStorage?.setItem(PREFS_KEY, JSON.stringify(persistedSnapshot));
    } catch {
      // ignore storage errors
    }

    if (isRestoringFromPopStateRef.current) {
      isRestoringFromPopStateRef.current = false;
      return;
    }

    try {
      const currentSearch = window.location.search || "";
      const nextSearch = serializeSearchString(persistedSnapshot, currentSearch);
      if (currentSearch !== nextSearch) {
        window.history.replaceState(
          window.history.state,
          "",
          `${window.location.pathname}${nextSearch}`
        );
      }
    } catch {
      // ignore history errors
    }
  }, [persistedSnapshot]);

  // Browser back/forward query param synchronization
  useEffect(() => {
    const handlePopState = () => {
      const rawSearch = window.location.search || "";
      if (!rawSearch) {
        // Preserve in-memory state cleanly when history entry has empty query string
        return;
      }

      let params = null;
      try {
        params = new URLSearchParams(rawSearch);
      } catch {
        return;
      }

      const current = snapshotRef.current;
      const next = applyUrlOverrides(params, current, { fromPopState: true });
      const changed = JSON.stringify(next) !== JSON.stringify(current);
      if (!changed) return;

      isRestoringFromPopStateRef.current = true;
      setTickerState(next.ticker);
      setStartDateState(next.startDate);
      setEndDateState(next.endDate);
      setSelectedModelsState(next.selectedModels);
      setHorizonState(next.horizon);
      setMetricState(next.metric);
      setChartPrefsState(next.chartPrefs);
      setAnalysisViewState(next.analysisView);
      setAnalysisSubTabState(next.analysisSubTab);
      setSentimentFiltersState(next.sentimentFilters);
      setVizVisibleModelsState(next.vizVisibleModels);
      setActiveJobIdState(next.activeJobId);
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const value = useMemo(
    () => ({
      ticker,
      setTicker,
      startDate,
      setStartDate,
      endDate,
      setEndDate,
      setDateRange,
      selectedModels,
      setSelectedModels,
      horizon,
      setHorizon,
      metric,
      setMetric,
      chartPrefs,
      setChartPrefs,
      analysisView,
      setAnalysisView,
      analysisSubTab,
      setAnalysisSubTab,
      sentimentFilters,
      setSentimentFilters,
      vizVisibleModels,
      setVizVisibleModels,
      activeJobId,
      setActiveJobId,
      theme,
      setTheme,
      toggleTheme,
      isDark: theme === "dark",
      sidebarCollapsed,
      setSidebarCollapsed,
      marketDataStatus,
      setMarketDataStatus,
      refreshKey,
      requestRefresh,
    }),
    [
      ticker,
      setTicker,
      startDate,
      setStartDate,
      endDate,
      setEndDate,
      setDateRange,
      selectedModels,
      setSelectedModels,
      horizon,
      setHorizon,
      metric,
      setMetric,
      chartPrefs,
      setChartPrefs,
      analysisView,
      setAnalysisView,
      analysisSubTab,
      setAnalysisSubTab,
      sentimentFilters,
      setSentimentFilters,
      vizVisibleModels,
      setVizVisibleModels,
      activeJobId,
      setActiveJobId,
      theme,
      toggleTheme,
      sidebarCollapsed,
      marketDataStatus,
      setMarketDataStatus,
      refreshKey,
      requestRefresh,
    ]
  );

  return createElement(AppStoreContext.Provider, { value }, children);
}

/**
 * Access shared SMART dashboard state.
 */
export function useAppStore() {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error("useAppStore must be used inside AppStoreProvider");
  }
  return ctx;
}

/**
 * Non-throwing store accessor for hooks that may run inside or outside AppStoreProvider.
 */
export function useOptionalAppStore() {
  return useContext(AppStoreContext);
}
