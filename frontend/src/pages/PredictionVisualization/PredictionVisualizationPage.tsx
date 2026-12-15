import { Activity, AlertCircle, Info, Target } from "lucide-react";
import { useMemo } from "react";
import {
  ActualVsPredictedChart,
  ResidualErrorChart,
} from "../../components/charts/ActualVsPredictedChart";
import { EmptyState } from "../../components/common/EmptyState";
import { ErrorBanner } from "../../components/common/ErrorBanner";
import { Loader } from "../../components/common/Loader";
import { MetricCard } from "../../components/common/MetricCard";
import { StaggerGroup, StaggerItem } from "../../components/common/MotionPrimitives";
import { useAppStore } from "../../store/appStore";
import { formatNumber, formatSignedNumber } from "../../utils/format";
import { computeResiduals } from "../../utils/indicators";
import { getModelColor, getModelLabel } from "../../utils/modelColors";

/**
 * Prediction Visualization workspace: walk-forward Actual vs Predicted chart,
 * historical residual error cards & chart, and persistent model visibility toggles.
 */
export function PredictionVisualizationPage({ job, loading, error }) {
  const { ticker, isDark, vizVisibleModels, setVizVisibleModels } = useAppStore();

  const matchedJob = job && job.ticker === ticker ? job : null;
  const availableKeys = useMemo(
    () => Object.keys(matchedJob?.testPredictions || {}),
    [matchedJob]
  );

  const effectiveVisibleModels = useMemo(() => {
    if (!availableKeys.length) return [];
    if (vizVisibleModels === null) return availableKeys;
    if (Array.isArray(vizVisibleModels)) {
      if (vizVisibleModels.length === 0) return [];
      const intersection = availableKeys.filter((k) => vizVisibleModels.includes(k));
      return intersection.length > 0 ? intersection : availableKeys;
    }
    return availableKeys;
  }, [availableKeys, vizVisibleModels]);

  const summaryModelKey = useMemo(() => {
    if (!availableKeys.length) return null;
    const pool = effectiveVisibleModels.length > 0 ? effectiveVisibleModels : availableKeys;
    return pool.find((k) => k !== "naive_baseline" && k !== "naive") || pool[0];
  }, [availableKeys, effectiveVisibleModels]);

  const errorSummary = useMemo(() => {
    if (!matchedJob?.testPredictions || !summaryModelKey) return null;
    const series = matchedJob.testPredictions[summaryModelKey];
    if (!series?.actuals?.length || !series?.predictions?.length) return null;
    const residuals = computeResiduals(series.actuals, series.predictions);
    if (!residuals.length) return null;
    const meanError = residuals.reduce((sum, r) => sum + r.error, 0) / residuals.length;
    const mae = residuals.reduce((sum, r) => sum + r.absError, 0) / residuals.length;
    const maxAbsError = Math.max(...residuals.map((r) => r.absError));
    return {
      modelKey: summaryModelKey,
      count: residuals.length,
      meanError,
      mae,
      maxAbsError,
    };
  }, [matchedJob, summaryModelKey]);

  if (loading || matchedJob?.status === "queued" || matchedJob?.status === "running") {
    return <Loader message="Waiting for test-window predictions..." />;
  }
  if (error) return <ErrorBanner message={error} />;
  if (!matchedJob || !availableKeys.length) {
    return (
      <EmptyState
        title={`No test-window visualization available for ${ticker}`}
        description="Run a forecast first to inspect walk-forward actual vs predicted prices on the chronological test window."
      />
    );
  }

  const hasConfidenceIntervals = Boolean(
    matchedJob.confidenceIntervals || matchedJob.futureIntervals
  );

  const handleToggleModel = (key) => {
    const next = effectiveVisibleModels.includes(key)
      ? effectiveVisibleModels.filter((m) => m !== key)
      : [...effectiveVisibleModels, key];
    setVizVisibleModels(next);
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-smart-text-primary">
            {matchedJob.ticker} Prediction Visualization
          </h1>
          {matchedJob.testWindow && (
            <p className="mt-0.5 tabular-nums text-xs text-smart-text-muted">
              Walk-forward test window: {matchedJob.testWindow.start} →{" "}
              {matchedJob.testWindow.end} ({matchedJob.testWindow.count} trading days)
            </p>
          )}
        </div>

        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Toggle model series"
        >
          {availableKeys.map((key) => {
            const active = effectiveVisibleModels.includes(key);
            const color = getModelColor(key, isDark);
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleToggleModel(key)}
                aria-pressed={active}
                className={`focus-ring-smart inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  active
                    ? "border-smart-border-luminous bg-smart-elevated text-smart-text-primary shadow-xs"
                    : "border-smart-border-subtle bg-transparent text-smart-text-muted opacity-65 hover:opacity-95"
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: active ? color : "#94a3b8" }}
                />
                <span>{getModelLabel(key)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {!hasConfidenceIntervals && (
        <div className="flex items-start gap-2.5 rounded-xl border border-smart-border-subtle bg-smart-elevated px-4 py-3 text-xs text-smart-text-secondary">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-smart-accent" />
          <span>
            Walk-forward test predictions show point estimates; statistical confidence intervals
            are not emitted by the current model endpoint.
          </span>
        </div>
      )}

      {/* Actual vs Predicted Main Chart */}
      <div className="smart-card-surface rounded-xl p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-smart-text-primary">
            Walk-Forward One-Step-Ahead Actual vs Predicted
          </h2>
          <span className="text-xs text-smart-text-muted">Drag bottom brush to zoom</span>
        </div>
        <ActualVsPredictedChart
          testPredictions={matchedJob.testPredictions}
          visibleModels={effectiveVisibleModels}
          onToggleModel={handleToggleModel}
        />
      </div>

      {/* Historical Error Summary Cards */}
      {errorSummary && (
        <StaggerGroup className="grid gap-4 sm:grid-cols-3">
          <StaggerItem>
            <MetricCard
              label={`Mean Residual (${getModelLabel(errorSummary.modelKey)})`}
              value={formatSignedNumber(errorSummary.meanError, 3)}
              accent="blue"
              subtext="Mean (Actual − Predicted) bias"
              icon={Activity}
            />
          </StaggerItem>
          <StaggerItem>
            <MetricCard
              label={`Test MAE (${getModelLabel(errorSummary.modelKey)})`}
              value={formatNumber(errorSummary.mae, 3)}
              accent="emerald"
              subtext={`${errorSummary.count} test observations`}
              icon={Target}
            />
          </StaggerItem>
          <StaggerItem>
            <MetricCard
              label="Max Absolute Error"
              value={formatNumber(errorSummary.maxAbsError, 3)}
              accent="amber"
              subtext="Peak single-step test deviation"
              icon={AlertCircle}
            />
          </StaggerItem>
        </StaggerGroup>
      )}

      {/* Residual Error Chart */}
      <div className="smart-card-surface rounded-xl p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-smart-text-primary">
              Historical Forecast Residual Error
            </h2>
            <p className="text-xs text-smart-text-muted">
              Daily signed residual (Actual − Predicted) across the walk-forward test window
            </p>
          </div>
        </div>
        <ResidualErrorChart
          testPredictions={matchedJob.testPredictions}
          visibleModels={effectiveVisibleModels}
          selectedModel={summaryModelKey}
        />
      </div>
    </section>
  );
}
