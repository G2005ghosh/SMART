import {
  Activity,
  ArrowRight,
  BarChart3,
  CandlestickChart,
  Clock,
  DollarSign,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { fetchModelComparison } from "../../api/comparison";
import { fetchTickerSentiment } from "../../api/sentiment";
import { fetchStockHistory, fetchStockSummary } from "../../api/stocks";
import { PriceChart } from "../../components/charts/PriceChart";
import { EmptyState } from "../../components/common/EmptyState";
import { ErrorBanner } from "../../components/common/ErrorBanner";
import { Loader } from "../../components/common/Loader";
import { MetricCard } from "../../components/common/MetricCard";
import { StaggerGroup, StaggerItem, TiltCard } from "../../components/common/MotionPrimitives";
import { DateRangePicker } from "../../components/controls/DateRangePicker";
import { StockSearch } from "../../components/controls/StockSearch";
import { TimeframeSelector } from "../../components/controls/TimeframeSelector";
import { useAppStore } from "../../store/AppStore";
import {
  formatCompactNumber,
  formatNumber,
  formatPercent,
  formatSignedNumber,
} from "../../utils/format";
import { computeCumulativeReturnPct } from "../../utils/indicators";
import { getModelColor, getModelLabel } from "../../utils/modelColors";

const AmbientMarketField = lazy(() =>
  import("../../components/common/AmbientMarketField")
);

/**
 * Overview dashboard section: cinematic 3D ambient hero, 3D KPI cards, enriched price chart,
 * and forecast/model/sentiment intelligence snapshot.
 */
export function OverviewPage({ onNavigate, job }) {
  const { ticker, startDate, endDate, activeJobId, setMarketDataStatus, isDark, refreshKey } = useAppStore();
  const [summary, setSummary] = useState(null);
  const [history, setHistory] = useState([]);
  const [comparison, setComparison] = useState(null);
  const [sentiment, setSentiment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [partialError, setPartialError] = useState(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setPartialError(null);

    Promise.allSettled([
      fetchStockSummary(ticker),
      fetchStockHistory(ticker, startDate, endDate),
      fetchModelComparison(ticker),
      fetchTickerSentiment(ticker),
    ])
      .then(([sumRes, histRes, compRes, sentRes]) => {
        if (!active) return;
        if (sumRes.status === "rejected") {
          setError(sumRes.reason || new Error("Failed to load stock summary."));
        } else {
          setSummary(sumRes.value);
          setMarketDataStatus({
            source: sumRes.value?.source ?? null,
            updatedAt: sumRes.value?.latestDate ?? null,
          });
          const firstSecondaryFailure = [histRes, compRes, sentRes].find(
            (res) => res.status === "rejected"
          );
          if (firstSecondaryFailure) {
            setPartialError(firstSecondaryFailure.reason);
          }
        }
        setHistory(histRes.status === "fulfilled" ? histRes.value?.prices || [] : []);
        setComparison(compRes.status === "fulfilled" ? compRes.value : null);
        setSentiment(sentRes.status === "fulfilled" ? sentRes.value : null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [ticker, startDate, endDate, activeJobId, setMarketDataStatus, retryKey, refreshKey]);

  const { periodReturnPct, recentCloses, recentVolumes, recentRsi, recentReturns } = useMemo(() => {
    const closes = history.map((b) => b.close);
    const { total, series } = computeCumulativeReturnPct(closes);
    return {
      periodReturnPct: total,
      recentCloses: history
        .slice(-20)
        .map((b) => b.close)
        .filter((v) => typeof v === "number" && Number.isFinite(v)),
      recentVolumes: history
        .slice(-20)
        .map((b) => b.volume)
        .filter((v) => typeof v === "number" && Number.isFinite(v)),
      recentRsi: history
        .slice(-20)
        .map((b) => b.rsi14)
        .filter((v) => typeof v === "number" && Number.isFinite(v)),
      recentReturns: series
        .slice(-20)
        .filter((v) => typeof v === "number" && Number.isFinite(v)),
    };
  }, [history]);

  if (loading) return <Loader message={`Loading overview for ${ticker}...`} />;
  if (error) return <ErrorBanner error={error} onRetry={() => setRetryKey((k) => k + 1)} />;
  if (!summary || summary.latestPrice === null) {
    return <EmptyState title={`No summary available for ${ticker}`} />;
  }

  const positive = (summary.change ?? 0) >= 0;
  const matchedJob = job && job.ticker === ticker ? job : null;
  const forecastModelKeys = Object.keys(matchedJob?.futureForecasts || {});
  const leadForecastModel =
    forecastModelKeys.length > 0
      ? comparison?.bestModel && matchedJob?.futureForecasts && matchedJob.futureForecasts[comparison.bestModel]
        ? comparison.bestModel
        : forecastModelKeys[0]
      : null;
  const leadSeries = leadForecastModel && matchedJob?.futureForecasts ? matchedJob.futureForecasts[leadForecastModel] || [] : [];
  const leadEndValue = Array.isArray(leadSeries) && leadSeries.length > 0 ? leadSeries[leadSeries.length - 1] : null;
  const forecastDelta =
    leadEndValue != null && summary?.latestPrice != null ? leadEndValue - summary.latestPrice : null;
  const forecastDeltaPct =
    forecastDelta != null && summary?.latestPrice ? (forecastDelta / summary.latestPrice) * 100 : null;

  const sentPos = sentiment?.distribution?.positive || 0;
  const sentNeu = sentiment?.distribution?.neutral || 0;
  const sentNeg = sentiment?.distribution?.negative || 0;
  const sentTotal = (Number(sentPos) || 0) + (Number(sentNeu) || 0) + (Number(sentNeg) || 0) || 1;
  const posPct = ((sentPos / sentTotal) * 100).toFixed(1);
  const neuPct = ((sentNeu / sentTotal) * 100).toFixed(1);
  const negPct = ((sentNeg / sentTotal) * 100).toFixed(1);

  return (
    <section className="space-y-6">
      {partialError && (
        <ErrorBanner
          error={partialError}
          onRetry={() => setRetryKey((k) => k + 1)}
        />
      )}
      {/* Cinematic Overview Hero with 3D Ambient Market Field */}
      <div className="smart-card-surface relative overflow-hidden rounded-2xl border border-smart-border-luminous bg-gradient-to-br from-white via-slate-50 to-slate-100/70 p-5 sm:p-7 dark:from-[#091122] dark:via-[#0c1528] dark:to-[#10203a]">
        <div className="pointer-events-none absolute inset-0 opacity-90">
          <Suspense fallback={null}>
            <AmbientMarketField />
          </Suspense>
        </div>

        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-smart-border-luminous bg-smart-surface/85 px-2.5 py-0.5 text-[11px] font-semibold text-smart-accent backdrop-blur-sm">
                <Sparkles className="h-3 w-3" />
                <span>SMART Quant Intelligence</span>
              </div>
              {summary.source && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-smart-border-subtle bg-smart-elevated/90 px-2.5 py-0.5 text-[11px] font-medium capitalize text-smart-text-secondary">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  {summary.source}
                </span>
              )}
              {summary.latestDate && (
                <span className="inline-flex items-center gap-1 rounded-full border border-smart-border-subtle bg-smart-elevated/90 px-2.5 py-0.5 text-[11px] text-smart-text-secondary">
                  <Clock className="h-3 w-3 text-smart-text-muted" />
                  <span className="tabular-nums">Latest bar: {summary.latestDate}</span>
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              <h1 className="text-2xl font-bold tracking-tight text-smart-text-primary sm:text-3xl">
                Understand the Market. Discover the Trends. Explore the Forecast.
              </h1>
              <h2 className="text-sm font-semibold tracking-tight text-smart-accent sm:text-base">
                {summary?.ticker || ticker} Overview
              </h2>
            </div>

            <p className="text-xs leading-relaxed text-smart-text-secondary sm:text-sm">
              Real-time market telemetry, multi-indicator technical diagnostics, FinBERT news
              sentiment, and walk-forward time-series forecasting across LSTM, GRU, ARIMA, and
              ARIMAX.
            </p>
          </div>

          <div className="flex flex-col items-stretch gap-3 sm:items-end">
            <div className="flex flex-wrap items-center gap-2.5">
              <StockSearch ariaLabel="Quick hero stock search" compact />
              <div className="2xl:hidden">
                <DateRangePicker />
              </div>
            </div>

            {onNavigate && (
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate("analysis")}
                  className="focus-ring-smart inline-flex h-9 items-center gap-1.5 rounded-lg border border-smart-border-subtle bg-smart-surface/90 px-3.5 text-xs font-semibold text-smart-text-primary shadow-xs backdrop-blur-sm transition hover:border-smart-border-luminous hover:bg-smart-hover"
                >
                  <CandlestickChart className="h-3.5 w-3.5 text-smart-accent" />
                  <span>Explore Analysis</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("prediction")}
                  className="focus-ring-smart smart-cta-gradient inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-95"
                >
                  <span>Forecast Workspace</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3D Floating KPI Cards */}
      <StaggerGroup className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StaggerItem>
          <MetricCard
            label="Latest Close"
            value={formatNumber(summary?.latestPrice)}
            delta={summary ? `${formatSignedNumber(summary.change)} (${formatPercent(summary.changePercent)})` : undefined}
            deltaPositive={positive}
            accent={positive ? "emerald" : "rose"}
            sparklineData={recentCloses}
            subtext={`Selected: ${summary?.ticker || ticker}`}
            icon={DollarSign}
            onClick={onNavigate ? () => onNavigate("analysis") : undefined}
            actionLabel={onNavigate ? "Stock Analysis" : undefined}
          />
        </StaggerItem>
        <StaggerItem>
          <MetricCard
            label="Volume & 52W Range"
            value={formatCompactNumber(summary?.volume)}
            accent="blue"
            sparklineData={recentVolumes}
            subtext={summary ? `52W: ${formatNumber(summary.low52Week)} – ${formatNumber(summary.high52Week)}` : undefined}
            icon={TrendingUp}
            onClick={onNavigate ? () => onNavigate("analysis") : undefined}
            actionLabel={onNavigate ? "Volume & OHLC" : undefined}
          />
        </StaggerItem>
        <StaggerItem>
          <MetricCard
            label="Return & Moving Avgs"
            value={
              periodReturnPct !== null
                ? formatPercent(periodReturnPct)
                : formatNumber(summary?.indicators?.sma20)
            }
            deltaPositive={periodReturnPct !== null ? periodReturnPct >= 0 : undefined}
            accent={
              periodReturnPct !== null ? (periodReturnPct >= 0 ? "emerald" : "rose") : "amber"
            }
            sparklineData={recentReturns}
            subtext={summary ? `SMA 20: ${formatNumber(summary.indicators?.sma20)} · SMA 50: ${formatNumber(summary.indicators?.sma50)}` : undefined}
            icon={BarChart3}
            onClick={onNavigate ? () => onNavigate("analysis") : undefined}
            actionLabel={onNavigate ? "Performance" : undefined}
          />
        </StaggerItem>
        <StaggerItem>
          <MetricCard
            label="Momentum & Volatility"
            value={`RSI ${formatNumber(summary?.indicators?.rsi14, 1)}`}
            accent="indigo"
            sparklineData={recentRsi}
            subtext={summary ? `20d Ann. Vol: ${formatPercent(
              summary.indicators?.volatility20 != null
                ? summary.indicators.volatility20 * 100
                : null
            )}` : undefined}
            icon={Activity}
            onClick={onNavigate ? () => onNavigate("analysis") : undefined}
            actionLabel={onNavigate ? "Indicators" : undefined}
          />
        </StaggerItem>
      </StaggerGroup>

      {/* Main Chart + Intelligence Stack */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="smart-card-surface rounded-xl p-5 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-smart-text-primary">
                Price Trend &amp; Moving Averages
              </h2>
              <p className="tabular-nums text-xs text-smart-text-muted">
                {history.length} trading days ({startDate} → {endDate})
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <TimeframeSelector />
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate("analysis")}
                  className="focus-ring-smart rounded text-xs font-semibold text-smart-accent hover:underline"
                >
                  Full Analysis →
                </button>
              )}
            </div>
          </div>
          {history.length > 0 ? (
            <PriceChart data={history} showVolume={false} showBrush={false} />
          ) : (
            <EmptyState title="No historical series loaded" />
          )}
        </div>

        <div className="space-y-4">
          {/* Forecast Result Summary */}
          <TiltCard
            onClick={onNavigate ? () => onNavigate("prediction") : undefined}
            onKeyDown={
              onNavigate
                ? (e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onNavigate("prediction");
                    }
                  }
                : undefined
            }
            role={onNavigate ? "button" : undefined}
            tabIndex={onNavigate ? 0 : undefined}
            className={`rounded-xl p-5 transition-colors hover:border-smart-border-luminous ${
              onNavigate ? "focus-ring-smart cursor-pointer" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-smart-text-primary">
                Forecast Result Summary
              </h2>
              {onNavigate && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigate("prediction");
                  }}
                  className="focus-ring-smart rounded text-xs font-semibold text-smart-accent hover:underline"
                >
                  Workspace →
                </button>
              )}
            </div>
            {leadForecastModel && leadEndValue != null ? (
              <div className="mt-3 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-smart-text-secondary">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: getModelColor(leadForecastModel, isDark) }}
                    />
                    {getModelLabel(leadForecastModel)} ({matchedJob.horizon}d)
                  </span>
                  <span className="tabular-nums text-base font-bold text-smart-text-primary">
                    {formatNumber(leadEndValue)}
                  </span>
                </div>
                {forecastDelta !== null && (
                  <div className="flex items-center justify-between">
                    <span className="text-smart-text-muted">Projected vs Close</span>
                    <span
                      className={`tabular-nums font-semibold ${
                        forecastDelta >= 0 ? "text-smart-positive" : "text-smart-negative"
                      }`}
                    >
                      {formatSignedNumber(forecastDelta)} ({formatPercent(forecastDeltaPct)})
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <p className="mt-3 text-xs text-smart-text-secondary">
                {comparison?.hasResults
                  ? `Latest benchmark leader: ${getModelLabel(comparison.bestModel)}. Open Forecast Workspace to inspect or run a ${ticker} projection.`
                  : `No active forecast projection for ${ticker} yet. Open Forecast Workspace to project future trading days.`}
              </p>
            )}
          </TiltCard>

          {/* Latest Model Overview */}
          <TiltCard
            onClick={onNavigate ? () => onNavigate("comparison") : undefined}
            onKeyDown={
              onNavigate
                ? (e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onNavigate("comparison");
                    }
                  }
                : undefined
            }
            role={onNavigate ? "button" : undefined}
            tabIndex={onNavigate ? 0 : undefined}
            className={`rounded-xl p-5 transition-colors hover:border-smart-border-luminous ${
              onNavigate ? "focus-ring-smart cursor-pointer" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-smart-text-primary">
                Latest Model Overview
              </h2>
              {onNavigate && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigate("comparison");
                  }}
                  className="focus-ring-smart rounded text-xs font-semibold text-smart-accent hover:underline"
                >
                  Details →
                </button>
              )}
            </div>
            {comparison?.hasResults ? (
              <div className="mt-3 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-smart-text-secondary">Best Model</span>
                  <span className="font-semibold text-smart-accent">
                    {getModelLabel(comparison.bestModel)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-smart-text-secondary">
                    Best {comparison.metric?.toUpperCase()}
                  </span>
                  <span className="tabular-nums font-mono font-semibold text-smart-text-primary">
                    {formatNumber(comparison.bestValue, 4)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-smart-text-secondary">Vs Naive Baseline</span>
                  <span
                    className={`font-semibold ${
                      comparison.beatsBaseline ? "text-smart-positive" : "text-smart-warning"
                    }`}
                  >
                    {comparison.beatsBaseline ? "Beats baseline" : "Below baseline"}
                  </span>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-xs text-smart-text-secondary">
                No completed forecast run for {ticker} yet. Click Run Forecast to evaluate models.
              </p>
            )}
          </TiltCard>

          {/* News Sentiment Snapshot */}
          <TiltCard
            onClick={onNavigate ? () => onNavigate("sentiment") : undefined}
            onKeyDown={
              onNavigate
                ? (e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onNavigate("sentiment");
                    }
                  }
                : undefined
            }
            role={onNavigate ? "button" : undefined}
            tabIndex={onNavigate ? 0 : undefined}
            className={`rounded-xl p-5 transition-colors hover:border-smart-border-luminous ${
              onNavigate ? "focus-ring-smart cursor-pointer" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-smart-text-primary">
                News Sentiment Snapshot
              </h2>
              {onNavigate && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigate("sentiment");
                  }}
                  className="focus-ring-smart rounded text-xs font-semibold text-smart-accent hover:underline"
                >
                  Articles →
                </button>
              )}
            </div>
            {sentiment?.totalArticles > 0 ? (
              <div className="mt-3 space-y-3">
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-2">
                    <p className="font-medium text-smart-positive">Pos</p>
                    <p className="tabular-nums mt-0.5 text-base font-bold text-smart-text-primary">
                      {sentPos}
                    </p>
                  </div>
                  <div className="rounded-lg border border-smart-border-subtle bg-smart-elevated p-2">
                    <p className="font-medium text-smart-text-secondary">Neu</p>
                    <p className="tabular-nums mt-0.5 text-base font-bold text-smart-text-primary">
                      {sentNeu}
                    </p>
                  </div>
                  <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-2">
                    <p className="font-medium text-smart-negative">Neg</p>
                    <p className="tabular-nums mt-0.5 text-base font-bold text-smart-text-primary">
                      {sentNeg}
                    </p>
                  </div>
                </div>
                <div
                  className="flex h-2 w-full overflow-hidden rounded-full bg-smart-elevated"
                  role="img"
                  aria-label={`Sentiment split: ${posPct}% positive, ${neuPct}% neutral, ${negPct}% negative`}
                >
                  {sentPos > 0 && (
                    <div style={{ width: `${posPct}%` }} className="h-full bg-emerald-500" />
                  )}
                  {sentNeu > 0 && (
                    <div
                      style={{ width: `${neuPct}%` }}
                      className="h-full bg-slate-400 dark:bg-slate-600"
                    />
                  )}
                  {sentNeg > 0 && (
                    <div style={{ width: `${negPct}%` }} className="h-full bg-rose-500" />
                  )}
                </div>
              </div>
            ) : (
              <p className="mt-3 text-xs text-smart-text-secondary">
                {sentiment?.notice || "No recent news articles available for this ticker."}
              </p>
            )}
          </TiltCard>
        </div>
      </div>
    </section>
  );
}
