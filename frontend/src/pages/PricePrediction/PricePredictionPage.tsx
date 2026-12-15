import { Info, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { fetchStockHistory } from "../../api/stocks";
import { ForecastChart } from "../../components/charts/ForecastChart";
import { EmptyState } from "../../components/common/EmptyState";
import { ErrorBanner } from "../../components/common/ErrorBanner";
import { Loader } from "../../components/common/Loader";
import { StaggerGroup, StaggerItem, TiltCard } from "../../components/common/MotionPrimitives";
import { DateRangePicker } from "../../components/controls/DateRangePicker";
import { HorizonSelector } from "../../components/controls/HorizonSelector";
import { ModelSelector } from "../../components/controls/ModelSelector";
import { useAppStore } from "../../store/AppStore";
import { formatNumber, formatPercent, formatSignedNumber } from "../../utils/format";
import { getModelColor, getModelLabel } from "../../utils/modelColors";

/**
 * Price Prediction workspace: forecasting cockpit + historical/future boundary chart + schedule table.
 */
export function PricePredictionPage({ job, loading, error, onRunForecast }) {
  const { ticker, startDate, endDate, metric, setMetric, isDark, refreshKey } = useAppStore();
  const [historicalTail, setHistoricalTail] = useState([]);

  const matchedJob = job && job.ticker === ticker ? job : null;

  useEffect(() => {
    let active = true;
    fetchStockHistory(ticker, startDate, endDate)
      .then((res) => {
        if (active && Array.isArray(res?.prices)) {
          setHistoricalTail(res.prices.slice(-30));
        }
      })
      .catch(() => {
        if (active) setHistoricalTail([]);
      });
    return () => {
      active = false;
    };
  }, [ticker, startDate, endDate, refreshKey]);

  const isRunning = loading || matchedJob?.status === "queued" || matchedJob?.status === "running";
  const models = Object.keys(matchedJob?.futureForecasts || {});
  const latestHistoricalClose =
    historicalTail.length > 0 ? historicalTail[historicalTail.length - 1]?.close : null;
  const hasConfidenceIntervals = Boolean(
    matchedJob?.confidenceIntervals || matchedJob?.futureIntervals
  );

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-smart-text-primary">
            Price Prediction
          </h1>
          <p className="mt-0.5 text-xs text-smart-text-muted">
            Configure models, evaluation metric, and horizon to generate future forecasts for{" "}
            <span className="font-mono font-semibold text-smart-text-primary">{ticker}</span>
          </p>
        </div>
        {matchedJob?.status && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold capitalize ${
              matchedJob.status === "completed"
                ? "border border-emerald-500/25 bg-emerald-500/10 text-smart-positive"
                : matchedJob.status === "failed"
                  ? "border border-rose-500/25 bg-rose-500/10 text-smart-negative"
                  : "border border-amber-500/25 bg-amber-500/10 text-smart-warning"
            }`}
          >
            Status: {matchedJob.status}
          </span>
        )}
      </div>

      {/* Forecasting Cockpit */}
      <div className="smart-card-surface rounded-xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3.5">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-smart-border-luminous bg-smart-elevated px-2.5 py-1.5 font-mono text-xs font-bold text-smart-accent">
              {ticker}
            </span>
            <ModelSelector />
            <HorizonSelector />
            <label className="flex items-center gap-2 text-xs text-smart-text-secondary">
              <span className="font-medium text-smart-text-muted">Metric</span>
              <select
                aria-label="Evaluation metric"
                value={metric}
                onChange={(e) => setMetric(e.target.value)}
                className="focus-ring-smart h-9 rounded-lg border border-smart-border-subtle bg-smart-elevated px-2.5 text-xs font-semibold uppercase text-smart-text-primary transition-colors focus:border-smart-accent focus:bg-smart-surface focus:outline-none dark:[color-scheme:dark]"
              >
                <option value="rmse">RMSE</option>
                <option value="mae">MAE</option>
                <option value="mape">MAPE</option>
              </select>
            </label>
            <DateRangePicker />
          </div>

          {onRunForecast && (
            <button
              type="button"
              onClick={onRunForecast}
              disabled={isRunning}
              className="focus-ring-smart smart-cta-gradient inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-4 text-xs font-semibold text-white shadow-sm transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60 md:min-h-10"
            >
              <Play className="h-3.5 w-3.5" />
              <span>{isRunning ? "Training Models..." : `Run Forecast (${ticker})`}</span>
            </button>
          )}
        </div>
      </div>

      {isRunning && <Loader message={`Training models (${matchedJob?.status || "queued"})...`} />}
      {error && <ErrorBanner message={error} />}

      {!isRunning && !error && (!matchedJob || !matchedJob.futureDates?.length) && (
        <EmptyState
          title={`No forecast generated yet for ${ticker}`}
          description="Select your models, evaluation metric, and horizon above, then click Run Forecast to train on the chronological split and project future trading days."
        />
      )}

      {!isRunning && matchedJob?.futureDates?.length > 0 && (
        <div className="space-y-5">
          {matchedJob.warnings?.length > 0 && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-900 dark:text-amber-200">
              {matchedJob.warnings.map((w, i) => (
                <p key={i}>{w}</p>
              ))}
            </div>
          )}

          {!hasConfidenceIntervals && (
            <div className="flex items-start gap-2.5 rounded-xl border border-smart-border-subtle bg-smart-elevated px-4 py-3 text-xs text-smart-text-secondary">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-smart-accent" />
              <span>
                The current model endpoint outputs point forecasts without statistical confidence
                intervals.
              </span>
            </div>
          )}

          {models.length > 0 && (
            <StaggerGroup className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {models.map((m) => {
                const series = matchedJob.futureForecasts[m] || [];
                const projectedEnd = series.length > 0 ? series[series.length - 1] : null;
                const delta =
                  projectedEnd != null && latestHistoricalClose != null
                    ? projectedEnd - latestHistoricalClose
                    : null;
                const deltaPct =
                  delta != null && latestHistoricalClose
                    ? (delta / latestHistoricalClose) * 100
                    : null;
                const positive = (delta ?? 0) >= 0;

                return (
                  <StaggerItem key={m}>
                    <TiltCard className="rounded-xl p-4 transition-colors hover:border-smart-border-luminous">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-smart-text-secondary">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: getModelColor(m, isDark) }}
                          />
                          {getModelLabel(m)}
                        </span>
                        <span className="tabular-nums text-[11px] text-smart-text-muted">
                          Day {matchedJob.horizon}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-baseline gap-2">
                        <span className="tabular-nums text-xl font-bold text-smart-text-primary">
                          {formatNumber(projectedEnd)}
                        </span>
                        {delta !== null && (
                          <span
                            className={`tabular-nums inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-semibold ${
                              positive
                                ? "bg-emerald-500/12 text-smart-positive"
                                : "bg-rose-500/12 text-smart-negative"
                            }`}
                          >
                            {formatSignedNumber(delta)} ({formatPercent(deltaPct)})
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-[11px] text-smart-text-muted">
                        {latestHistoricalClose != null
                          ? `vs latest close ${formatNumber(latestHistoricalClose)}`
                          : "End-of-horizon projection"}
                      </p>
                    </TiltCard>
                  </StaggerItem>
                );
              })}
            </StaggerGroup>
          )}

          <div className="smart-card-surface rounded-xl p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-smart-text-primary">
                  {matchedJob.ticker} Historical Close vs {matchedJob.horizon}-Day Future Forecast
                </h2>
                <p className="text-xs text-smart-text-muted">
                  Solid line = historical close · Dashed lines = projected prices · Model v
                  {matchedJob.modelVersion}
                </p>
              </div>
            </div>
            <ForecastChart
              futureDates={matchedJob.futureDates}
              futureForecasts={matchedJob.futureForecasts}
              historicalTail={historicalTail}
              confidenceIntervals={matchedJob.confidenceIntervals || null}
              futureIntervals={matchedJob.futureIntervals || null}
            />
          </div>

          <div className="smart-card-surface overflow-x-auto rounded-xl">
            <table className="min-w-full divide-y divide-[var(--smart-border-subtle)] text-sm">
              <thead className="sticky top-0 z-10 bg-smart-elevated text-left text-xs font-semibold uppercase tracking-wider text-smart-text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    Future Date
                  </th>
                  {models.map((m) => (
                    <th key={m} scope="col" className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: getModelColor(m, isDark) }}
                        />
                        {getModelLabel(m)}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--smart-border-subtle)]">
                {matchedJob.futureDates.map((d, idx) => (
                  <tr key={d} className="transition-colors hover:bg-smart-hover">
                    <td className="tabular-nums px-4 py-2.5 font-mono text-xs text-smart-text-muted">
                      {d}
                    </td>
                    {models.map((m) => (
                      <td
                        key={m}
                        className="tabular-nums px-4 py-2.5 font-medium text-smart-text-primary"
                      >
                        {formatNumber(matchedJob.futureForecasts[m]?.[idx])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
