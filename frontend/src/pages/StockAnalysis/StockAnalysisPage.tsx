import { useEffect, useMemo, useState } from "react";
import { fetchStockHistory } from "../../api/stocks";
import { IndicatorSubCharts } from "../../components/charts/IndicatorSubCharts";
import { PriceChart } from "../../components/charts/PriceChart";
import { EmptyState } from "../../components/common/EmptyState";
import { ErrorBanner } from "../../components/common/ErrorBanner";
import { Loader } from "../../components/common/Loader";
import { StaggerGroup, StaggerItem, TiltCard } from "../../components/common/MotionPrimitives";
import { DateRangePicker } from "../../components/controls/DateRangePicker";
import { TimeframeSelector } from "../../components/controls/TimeframeSelector";
import { useAppStore } from "../../store/AppStore";
import { formatCompactNumber, formatNumber, formatPercent } from "../../utils/format";
import { computeCumulativeReturnPct, enrichPriceSeries } from "../../utils/indicators";

const CHART_MODES = [
  { id: "line", label: "Line" },
  { id: "candlestick", label: "Candlestick" },
  { id: "ohlc", label: "OHLC" },
];

/**
 * Stock Analysis workspace: interactive Line/Candlestick/OHLC chart, persistent indicator overlays,
 * RSI/MACD/Volatility sub-charts, and enriched OHLCV table.
 */
export function StockAnalysisPage() {
  const {
    ticker,
    startDate,
    endDate,
    chartPrefs,
    setChartPrefs,
    analysisView,
    setAnalysisView,
    analysisSubTab,
    setAnalysisSubTab,
    setMarketDataStatus,
    refreshKey,
  } = useAppStore();

  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchStockHistory(ticker, startDate, endDate)
      .then((res) => {
        if (!active) return;
        setHistory(res);
        const bars = res?.prices || [];
        const latestBar = bars.length > 0 ? bars[bars.length - 1] : null;
        setMarketDataStatus({
          source: res?.source ?? null,
          updatedAt: latestBar?.date ?? null,
        });
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [ticker, startDate, endDate, setMarketDataStatus, refreshKey]);

  const prices = useMemo(() => history?.prices || [], [history]);

  const { enrichedRows, periodReturnPct } = useMemo(() => {
    if (!prices.length) return { enrichedRows: [], periodReturnPct: null };
    const enriched = enrichPriceSeries(prices);
    const closes = prices.map((b) => b.close);
    const { total } = computeCumulativeReturnPct(closes);
    return {
      enrichedRows: [...enriched].reverse().slice(0, 60),
      periodReturnPct: total,
    };
  }, [prices]);

  if (loading) return <Loader message={`Loading historical prices for ${ticker}...`} />;
  if (error) return <ErrorBanner message={error} />;
  if (!prices.length) {
    return <EmptyState title={`No historical price bars found for ${ticker}`} />;
  }

  const latest = prices[prices.length - 1];
  const chartHeading =
    chartPrefs.chartType === "candlestick"
      ? "OHLC Candlestick & Volume"
      : chartPrefs.chartType === "ohlc"
        ? "OHLC Tick Bars & Volume"
        : "Closing Price, Moving Averages & Volume";

  const handleToggleIndicator = (key) => {
    const current = chartPrefs.indicators || [];
    const next = current.includes(key)
      ? current.filter((item) => item !== key)
      : [...current, key];
    setChartPrefs({ indicators: next });
  };

  const handleToggleVolume = () => {
    setChartPrefs({ showVolume: !chartPrefs.showVolume });
  };

  const kpis = [
    { label: "Close", val: formatNumber(latest.close) },
    { label: "SMA 20", val: formatNumber(latest.sma20) },
    { label: "SMA 50", val: formatNumber(latest.sma50) },
    { label: "RSI (14)", val: formatNumber(latest.rsi14, 1) },
    {
      label: "Volatility (20d)",
      val: formatPercent(latest.volatility20 != null ? latest.volatility20 * 100 : null),
    },
    {
      label: "Period Return",
      val: formatPercent(periodReturnPct),
      tone:
        periodReturnPct === null
          ? "default"
          : periodReturnPct >= 0
            ? "positive"
            : "negative",
    },
  ];

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-smart-text-primary">
            {ticker} Stock Analysis
          </h1>
          <p className="mt-0.5 text-xs text-smart-text-muted">
            {prices.length} cleaned trading days · source: {history.source}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <TimeframeSelector />
          <div className="2xl:hidden">
            <DateRangePicker />
          </div>

          {analysisView === "chart" && (
            <div
              role="group"
              aria-label="Chart type"
              className="inline-flex rounded-lg border border-smart-border-subtle bg-smart-elevated p-0.5"
            >
              {CHART_MODES.map((type) => {
                const active = chartPrefs.chartType === type.id;
                return (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setChartPrefs({ chartType: type.id })}
                    aria-pressed={active}
                    className={`focus-ring-smart rounded-md px-3 py-1 text-xs font-semibold transition ${
                      active
                        ? "bg-smart-accent text-white shadow-xs dark:text-slate-950"
                        : "text-smart-text-secondary hover:text-smart-text-primary"
                    }`}
                  >
                    {type.label}
                  </button>
                );
              })}
            </div>
          )}

          <div
            role="group"
            aria-label="Analysis view mode"
            className="inline-flex rounded-lg border border-smart-border-subtle bg-smart-elevated p-0.5"
          >
            {["chart", "table"].map((mode) => {
              const active = analysisView === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setAnalysisView(mode)}
                  aria-pressed={active}
                  className={`focus-ring-smart rounded-md px-3 py-1 text-xs font-semibold capitalize transition ${
                    active
                      ? "bg-smart-accent text-white shadow-xs dark:text-slate-950"
                      : "text-smart-text-secondary hover:text-smart-text-primary"
                  }`}
                >
                  {mode}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <StaggerGroup className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        {kpis.map((item) => (
          <StaggerItem key={item.label}>
            <TiltCard className="rounded-xl px-4 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-smart-text-muted">
                {item.label}
              </p>
              <p
                className={`tabular-nums mt-1 text-lg font-bold ${
                  item.tone === "positive"
                    ? "text-smart-positive"
                    : item.tone === "negative"
                      ? "text-smart-negative"
                      : "text-smart-text-primary"
                }`}
              >
                {item.val}
              </p>
            </TiltCard>
          </StaggerItem>
        ))}
      </StaggerGroup>

      {analysisView === "chart" ? (
        <div className="space-y-5">
          <div className="smart-card-surface rounded-xl p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-smart-text-primary">{chartHeading}</h2>
              <span className="text-xs text-smart-text-muted">Drag bottom brush to zoom</span>
            </div>
            <PriceChart
              data={prices}
              chartType={chartPrefs.chartType}
              showVolume={chartPrefs.showVolume}
              showBrush
              visibleIndicators={chartPrefs.indicators}
              onToggleIndicator={handleToggleIndicator}
              onToggleVolume={handleToggleVolume}
            />
          </div>

          <IndicatorSubCharts
            data={prices}
            activeTab={analysisSubTab}
            onTabChange={setAnalysisSubTab}
          />
        </div>
      ) : (
        <div className="smart-card-surface overflow-x-auto rounded-xl">
          <table className="min-w-full divide-y divide-[var(--smart-border-subtle)] text-sm">
            <thead className="sticky top-0 z-10 bg-smart-elevated text-left text-xs font-semibold uppercase tracking-wider text-smart-text-muted">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Date
                </th>
                <th scope="col" className="px-4 py-3">
                  Open
                </th>
                <th scope="col" className="px-4 py-3">
                  High
                </th>
                <th scope="col" className="px-4 py-3">
                  Low
                </th>
                <th scope="col" className="px-4 py-3">
                  Close
                </th>
                <th scope="col" className="px-4 py-3">
                  Daily %
                </th>
                <th scope="col" className="px-4 py-3">
                  Volume
                </th>
                <th scope="col" className="px-4 py-3">
                  SMA 20
                </th>
                <th scope="col" className="px-4 py-3">
                  EMA 12
                </th>
                <th scope="col" className="px-4 py-3">
                  RSI (14)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--smart-border-subtle)]">
              {enrichedRows.map((bar) => {
                const dailyPct = bar.dailyPctChange;
                return (
                  <tr key={bar.date} className="transition-colors hover:bg-smart-hover">
                    <td className="tabular-nums whitespace-nowrap px-4 py-2.5 font-mono text-xs text-smart-text-muted">
                      {bar.date}
                    </td>
                    <td className="tabular-nums px-4 py-2.5 text-smart-text-secondary">
                      {formatNumber(bar.open)}
                    </td>
                    <td className="tabular-nums px-4 py-2.5 text-smart-text-secondary">
                      {formatNumber(bar.high)}
                    </td>
                    <td className="tabular-nums px-4 py-2.5 text-smart-text-secondary">
                      {formatNumber(bar.low)}
                    </td>
                    <td className="tabular-nums px-4 py-2.5 font-semibold text-smart-text-primary">
                      {formatNumber(bar.close)}
                    </td>
                    <td
                      className={`tabular-nums px-4 py-2.5 font-medium ${
                        typeof dailyPct !== "number"
                          ? "text-smart-text-muted"
                          : dailyPct >= 0
                            ? "text-smart-positive"
                            : "text-smart-negative"
                      }`}
                    >
                      {formatPercent(dailyPct)}
                    </td>
                    <td className="tabular-nums px-4 py-2.5 text-smart-text-secondary">
                      {formatCompactNumber(bar.volume)}
                    </td>
                    <td className="tabular-nums px-4 py-2.5 text-smart-text-secondary">
                      {formatNumber(bar.sma20)}
                    </td>
                    <td className="tabular-nums px-4 py-2.5 text-smart-text-secondary">
                      {formatNumber(bar.ema12)}
                    </td>
                    <td className="tabular-nums px-4 py-2.5 text-smart-text-secondary">
                      {formatNumber(bar.rsi14, 1)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
