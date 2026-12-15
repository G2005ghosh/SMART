import { Award, CheckCircle2, Info } from "lucide-react";
import { useEffect, useState } from "react";
import { fetchModelComparison } from "../../api/comparison";
import { MetricsBarChart } from "../../components/charts/MetricsBarChart";
import { EmptyState } from "../../components/common/EmptyState";
import { ErrorBanner } from "../../components/common/ErrorBanner";
import { Loader } from "../../components/common/Loader";
import { TiltCard } from "../../components/common/MotionPrimitives";
import { MetricsTable } from "../../components/tables/MetricsTable";
import { useAppStore } from "../../store/AppStore";
import { formatNumber } from "../../utils/format";
import { getModelColor, getModelLabel } from "../../utils/modelColors";

function normalizeModelKey(modelKey) {
  const key = typeof modelKey === "string" ? modelKey.trim().toLowerCase() : "";
  return key === "naive" ? "naive_baseline" : key;
}

/**
 * Model Comparison workspace: MAE, RMSE, MAPE table + bar chart, status chips, naive baseline, and winner highlight.
 */
export function ModelComparisonPage() {
  const { ticker, metric, setMetric, selectedModels, activeJobId, isDark, refreshKey } = useAppStore();
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchModelComparison(ticker, metric)
      .then((res) => {
        if (active) setComparison(res);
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
  }, [ticker, metric, activeJobId, refreshKey]);

  if (loading) return <Loader message={`Loading model comparison for ${ticker}...`} />;
  if (error) return <ErrorBanner message={error} />;
  if (!comparison || !comparison.hasResults) {
    return (
      <EmptyState
        title={`No completed evaluation runs for ${ticker}`}
        description="Run a forecast first to compare LSTM, GRU, ARIMA, ARIMAX, and the naive baseline on the shared test window."
      />
    );
  }

  const rows = comparison.rows || [];
  const evaluatedNormalized = new Set(rows.map((r) => normalizeModelKey(r.model)));
  const missingSelected = (selectedModels || []).filter(
    (m) => !evaluatedNormalized.has(normalizeModelKey(m))
  );

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-smart-text-primary">
            {ticker} Model Comparison
          </h1>
          {comparison.testWindow && (
            <p className="mt-0.5 tabular-nums text-xs text-smart-text-muted">
              Shared test window: {comparison.testWindow.start} → {comparison.testWindow.end} (
              {comparison.testWindow.count} trading days) · Model v{comparison.modelVersion}
            </p>
          )}
        </div>
        <label className="flex items-center gap-2 text-xs text-smart-text-secondary">
          <span className="font-medium text-smart-text-muted">Rank by</span>
          <select
            aria-label="Rank models by metric"
            value={metric}
            onChange={(e) => setMetric(e.target.value)}
            className="focus-ring-smart h-9 rounded-lg border border-smart-border-subtle bg-smart-elevated px-3 text-xs font-semibold text-smart-text-primary transition-colors focus:border-smart-accent focus:bg-smart-surface focus:outline-none dark:[color-scheme:dark]"
          >
            <option value="rmse">RMSE (Root Mean Squared Error)</option>
            <option value="mae">MAE (Mean Absolute Error)</option>
            <option value="mape">MAPE (Mean Absolute % Error)</option>
          </select>
        </label>
      </div>

      {/* 3D Winner & Baseline Banner */}
      <TiltCard className="rounded-xl p-5 transition-colors hover:border-smart-border-luminous">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/12 text-smart-accent dark:bg-cyan-500/15">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-smart-text-muted">
                Best Performing Model ({comparison.metric?.toUpperCase()})
              </p>
              <p className="text-base font-bold text-smart-text-primary">
                {comparison.bestModel ? getModelLabel(comparison.bestModel) : "None"}
                {comparison.bestValue !== null && comparison.bestValue !== undefined && (
                  <span className="tabular-nums ml-2 font-mono text-sm font-semibold text-smart-accent">
                    ({formatNumber(comparison.bestValue, 4)})
                  </span>
                )}
              </p>
            </div>
          </div>

          <div
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              comparison.beatsBaseline
                ? "border border-emerald-500/25 bg-emerald-500/10 text-smart-positive"
                : "border border-amber-500/25 bg-amber-500/10 text-smart-warning"
            }`}
          >
            {comparison.beatsBaseline ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <Info className="h-3.5 w-3.5" />
            )}
            <span>
              {comparison.beatsBaseline
                ? "Outperforms Naive Baseline"
                : "Does not beat Naive Baseline on this test window"}
            </span>
          </div>
        </div>

        {/* Model Status Chips */}
        <div
          className="mt-4 flex flex-wrap items-center gap-2 border-t border-smart-border-subtle pt-3.5"
          aria-label="Model evaluation statuses"
        >
          {rows.map((row) => {
            const isBest = Boolean(
              row.isBest ?? (comparison.bestModel && row.model === comparison.bestModel)
            );
            const isBaseline = Boolean(
              row.isBaseline ?? (row.model === "naive_baseline" || row.model === "naive")
            );
            const activeMetric = comparison.metric || metric;
            const beatsBaseline = Boolean(
              row.beatsBaseline ??
                (!isBaseline &&
                  comparison.baselineValue != null &&
                  Number.isFinite(row[activeMetric]) &&
                  row[activeMetric] < comparison.baselineValue)
            );
            const statusText = isBest
              ? "Best Model"
              : isBaseline
                ? "Baseline"
                : beatsBaseline
                  ? "Beats Baseline"
                  : "Evaluated";
            const badgeClass = isBest
              ? "border-emerald-500/30 bg-emerald-500/10 text-smart-positive"
              : beatsBaseline
                ? "border-smart-border-luminous bg-smart-elevated text-smart-accent"
                : "border-smart-border-subtle bg-smart-elevated text-smart-text-secondary";

            return (
              <span
                key={row.model}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium ${badgeClass}`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: getModelColor(row.model, isDark) }}
                />
                <span className="font-semibold">{getModelLabel(row.model)}</span>
                <span className="opacity-75">· {statusText}</span>
              </span>
            );
          })}

          {missingSelected.map((m) => (
            <span
              key={`missing-${m}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-smart-border-subtle bg-smart-canvas/60 px-2.5 py-1 text-xs font-medium text-smart-text-muted"
            >
              <span className="h-2 w-2 rounded-full bg-slate-400" />
              <span className="font-semibold">{getModelLabel(m)}</span>
              <span>· Not evaluated in latest run</span>
            </span>
          ))}
        </div>
      </TiltCard>

      {comparison.warnings?.length > 0 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-900 dark:text-amber-200">
          {comparison.warnings.map((w, i) => (
            <p key={i}>{w}</p>
          ))}
        </div>
      )}

      {comparison.sentimentCoverage && (
        <div className="flex items-start gap-2.5 rounded-xl border border-smart-border-subtle bg-smart-elevated px-4 py-3 text-xs text-smart-text-secondary">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-smart-accent" />
          <div>
            <span className="font-semibold text-smart-text-primary">
              ARIMAX Sentiment Coverage:{" "}
            </span>
            {typeof comparison.sentimentCoverage === "string" ? (
              <span>{comparison.sentimentCoverage}</span>
            ) : (
              <span className="tabular-nums">
                {comparison.sentimentCoverage.daysWithSentiment != null
                  ? `${comparison.sentimentCoverage.daysWithSentiment} days with news sentiment`
                  : "Sentiment features tracked"}
                {comparison.sentimentCoverage.totalArticles != null &&
                  ` · ${comparison.sentimentCoverage.totalArticles} articles`}
                {comparison.sentimentCoverage.start &&
                  comparison.sentimentCoverage.end &&
                  ` (${comparison.sentimentCoverage.start} → ${comparison.sentimentCoverage.end})`}
              </span>
            )}
          </div>
        </div>
      )}

      <MetricsTable rows={rows} bestModel={comparison.bestModel} />

      <div className="smart-card-surface rounded-xl p-5">
        <h2 className="mb-3 text-sm font-semibold text-smart-text-primary">
          Error Metrics Comparison (Lower is Better)
        </h2>
        <MetricsBarChart rows={rows} />
      </div>
    </section>
  );
}
