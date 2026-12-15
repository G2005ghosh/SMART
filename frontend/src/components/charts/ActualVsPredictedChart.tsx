import { useEffect, useMemo, useState } from "react";
import { useReducedMotion } from "framer-motion";
import {
  Bar,
  Brush,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useOptionalAppStore } from "../../store/AppStore";
import { formatCurrency, formatNumber, formatSignedNumber } from "../../utils/format";
import { computeResiduals } from "../../utils/indicators";
import { getChartTheme, getModelColor, getModelLabel } from "../../utils/modelColors";

interface ActualPredTooltipProps {
  active?: boolean;
  payload?: any[];
  label?: string;
  palette: any;
  isDark: boolean;
}

function ActualPredTooltip({ active, payload, label, palette, isDark }: ActualPredTooltipProps) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  const actualVal = row.actual;
  const modelEntries = payload.filter(
    (p) => p.dataKey && p.dataKey !== "actual" && Number.isFinite(p.value)
  );

  return (
    <div
      style={{
        backgroundColor: palette.tooltipBg,
        borderColor: palette.tooltipBorder,
        color: palette.tooltipText,
      }}
      className="min-w-[205px] rounded-xl border px-3 py-2.5 text-xs shadow-xl"
    >
      <p className="mb-1.5 font-semibold tracking-tight">{label}</p>
      <div className="space-y-1 tabular-nums">
        {Number.isFinite(actualVal) && (
          <p className="flex justify-between gap-4">
            <span style={{ color: palette.actual }} className="font-medium">
              Actual (Test)
            </span>
            <span className="font-semibold">{formatCurrency(actualVal)}</span>
          </p>
        )}
        {modelEntries.map((entry) => {
          const key = entry.dataKey as string;
          const pred = entry.value;
          const err = Number.isFinite(actualVal) ? actualVal - pred : null;
          return (
            <p key={key} className="flex items-center justify-between gap-4">
              <span style={{ color: getModelColor(key, isDark) }} className="font-medium">
                {getModelLabel(key)}
              </span>
              <span className="font-medium">
                {formatCurrency(pred)}
                {err !== null && (
                  <span className="ml-1.5 text-[11px] opacity-75">
                    ({formatSignedNumber(err, 2)})
                  </span>
                )}
              </span>
            </p>
          );
        })}
      </div>
    </div>
  );
}

interface ActualVsPredictedChartProps {
  testPredictions: any;
  visibleModels: string[];
  onToggleModel: (key: string) => void;
}

/**
 * Interactive Actual vs Predicted chart on the shared test window with zoom brush & keyboard-accessible series toggles.
 */
export function ActualVsPredictedChart({
  testPredictions,
  visibleModels,
  onToggleModel,
}: ActualVsPredictedChartProps) {
  const store = useOptionalAppStore();
  const isDark = store?.isDark ?? false;
  const prefersReduced = useReducedMotion();

  const allKeys = useMemo(
    () => (testPredictions ? Object.keys(testPredictions) : []),
    [testPredictions]
  );

  const [showActual, setShowActual] = useState(true);
  const [localHidden, setLocalHidden] = useState([]);

  useEffect(() => {
    setLocalHidden([]);
  }, [visibleModels, testPredictions]);

  const activeKeys = useMemo(() => {
    const base = Array.isArray(visibleModels)
      ? allKeys.filter((k) => visibleModels.includes(k))
      : allKeys;
    if (typeof onToggleModel === "function") return base;
    return base.filter((k) => !localHidden.includes(k));
  }, [allKeys, visibleModels, onToggleModel, localHidden]);

  const rows = useMemo(() => {
    if (!testPredictions || !allKeys.length) return [];
    const baseKey = testPredictions.naive_baseline?.dates?.length
      ? "naive_baseline"
      : allKeys.find((k) => testPredictions[k]?.dates?.length);
    const baseSeries = baseKey ? testPredictions[baseKey] : null;
    if (!baseSeries?.dates?.length) return [];

    return baseSeries.dates.map((d: string, idx: number) => {
      const point: Record<string, any> = { date: d, actual: baseSeries.actuals?.[idx] };
      for (const key of activeKeys) {
        const series = testPredictions[key];
        const matchIdx = series?.dates?.indexOf(d) ?? -1;
        if (matchIdx >= 0) {
          point[key] = series?.predictions?.[matchIdx];
        }
      }
      return point;
    });
  }, [testPredictions, allKeys, activeKeys]);

  if (!testPredictions || !allKeys.length || !rows.length) return null;

  const palette = getChartTheme(isDark);

  const handleToggleModel = (key) => {
    if (typeof onToggleModel === "function") {
      onToggleModel(key);
    } else {
      setLocalHidden((prev) =>
        prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
      );
    }
  };

  const chipKeys = Array.isArray(visibleModels) && typeof onToggleModel !== "function"
    ? allKeys.filter((k) => visibleModels.includes(k))
    : allKeys;

  return (
    <div className="space-y-3">
      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Toggle actual and predicted series"
      >
        <button
          type="button"
          onClick={() => setShowActual((prev) => !prev)}
          aria-pressed={showActual}
          className={`focus-ring-smart inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
            showActual
              ? "border-[var(--smart-border-luminous)] bg-[var(--smart-bg-elevated)] text-[var(--smart-text-primary)]"
              : "border-[var(--smart-border-subtle)] bg-transparent text-[var(--smart-text-muted)] opacity-60"
          }`}
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: showActual ? palette.actual : palette.axis }}
          />
          <span>Actual (Test)</span>
        </button>

        {chipKeys.map((key) => {
          const active = activeKeys.includes(key);
          const color = getModelColor(key, isDark);
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleToggleModel(key)}
              aria-pressed={active}
              className={`focus-ring-smart inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                active
                  ? "border-[var(--smart-border-luminous)] bg-[var(--smart-bg-elevated)] text-[var(--smart-text-primary)]"
                  : "border-[var(--smart-border-subtle)] bg-transparent text-[var(--smart-text-muted)] opacity-60 hover:opacity-90"
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: active ? color : palette.axis }}
              />
              <span>{getModelLabel(key)}</span>
            </button>
          );
        })}
      </div>

      <div className="h-80 w-full sm:h-96">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 10, right: 20, left: 0, bottom: 8 }}>
            <CartesianGrid strokeDasharray="2 4" stroke={palette.grid} vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11, fill: palette.axis }}
              tickLine={false}
              axisLine={{ stroke: palette.grid }}
              minTickGap={18}
            />
            <YAxis
              domain={["auto", "auto"]}
              tick={{ fontSize: 11, fill: palette.axis }}
              tickLine={false}
              axisLine={false}
              width={56}
            />
            <Tooltip
              cursor={{ stroke: palette.crosshair, strokeWidth: 1, strokeDasharray: "3 3" }}
              content={<ActualPredTooltip palette={palette} isDark={isDark} />}
            />
            {showActual && (
              <Line
                type="monotone"
                dataKey="actual"
                name="Actual (Test)"
                stroke={palette.actual}
                strokeWidth={2.5}
                dot={false}
                isAnimationActive={!prefersReduced}
                animationDuration={650}
              />
            )}
            {activeKeys.map((key) => (
              <Line
                key={key}
                type="monotone"
                dataKey={key}
                name={getModelLabel(key)}
                stroke={getModelColor(key, isDark)}
                strokeWidth={1.8}
                strokeDasharray={
                  key === "naive_baseline" || key === "naive" ? "4 4" : undefined
                }
                dot={false}
                isAnimationActive={!prefersReduced}
                animationDuration={650}
              />
            ))}
            {rows.length > 15 && (
              <Brush
                dataKey="date"
                height={22}
                stroke={palette.primary}
                fill={isDark ? "#0f172a" : "#f8fafc"}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function ResidualTooltip({ active, payload, label, palette, modelLabel }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div
      style={{
        backgroundColor: palette.tooltipBg,
        borderColor: palette.tooltipBorder,
        color: palette.tooltipText,
      }}
      className="min-w-[195px] rounded-xl border px-3 py-2.5 text-xs shadow-xl"
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="font-semibold">{label}</span>
        <span className="text-[11px] opacity-75">{modelLabel}</span>
      </div>
      <div className="space-y-0.5 tabular-nums">
        <p className="flex justify-between gap-4">
          <span className="opacity-75">Actual</span>
          <span>{formatCurrency(row.actual)}</span>
        </p>
        <p className="flex justify-between gap-4">
          <span className="opacity-75">Predicted</span>
          <span>{formatCurrency(row.predicted)}</span>
        </p>
        <p className="flex justify-between gap-4">
          <span className="opacity-75">Residual (A - P)</span>
          <span
            className="font-semibold"
            style={{ color: row.error >= 0 ? palette.positive : palette.negative }}
          >
            {formatSignedNumber(row.error, 3)}
          </span>
        </p>
        <p className="flex justify-between gap-4 opacity-80">
          <span>Abs Error</span>
          <span>{formatNumber(row.absError, 3)}</span>
        </p>
      </div>
    </div>
  );
}

/**
 * Historical Forecast Residual Error chart (`actual - predicted` computed via `computeResiduals`).
 */
export function ResidualErrorChart({ testPredictions, visibleModels, selectedModel }) {
  const store = useOptionalAppStore();
  const isDark = store?.isDark ?? false;
  const prefersReduced = useReducedMotion();

  const availableKeys = useMemo(() => {
    if (!testPredictions) return [];
    const keys = Object.keys(testPredictions).filter(
      (k) =>
        Array.isArray(testPredictions[k]?.actuals) &&
        Array.isArray(testPredictions[k]?.predictions) &&
        testPredictions[k].predictions.length > 0
    );
    if (Array.isArray(visibleModels) && visibleModels.length > 0) {
      const filtered = keys.filter((k) => visibleModels.includes(k));
      return filtered.length > 0 ? filtered : keys;
    }
    return keys;
  }, [testPredictions, visibleModels]);

  const defaultModel = useMemo(() => {
    if (!availableKeys.length) return null;
    if (selectedModel && availableKeys.includes(selectedModel)) return selectedModel;
    return availableKeys.find((k) => k !== "naive_baseline" && k !== "naive") || availableKeys[0];
  }, [availableKeys, selectedModel]);

  const [activeModel, setActiveModel] = useState(defaultModel);

  useEffect(() => {
    if (!activeModel || !availableKeys.includes(activeModel)) {
      setActiveModel(defaultModel);
    }
  }, [activeModel, availableKeys, defaultModel]);

  const effectiveModel = activeModel && availableKeys.includes(activeModel) ? activeModel : defaultModel;

  const residualRows = useMemo(() => {
    if (!testPredictions || !effectiveModel) return [];
    const series = testPredictions[effectiveModel];
    if (
      !series?.dates?.length ||
      !Array.isArray(series.actuals) ||
      !Array.isArray(series.predictions)
    ) {
      return [];
    }
    const len = Math.min(series.actuals.length, series.predictions.length);
    const rows = [];
    for (let i = 0; i < len; i += 1) {
      const [item] = computeResiduals([series.actuals[i]], [series.predictions[i]]);
      if (item) {
        rows.push({
          date: series.dates?.[i] || `#${i + 1}`,
          ...item,
        });
      }
    }
    return rows;
  }, [testPredictions, effectiveModel]);

  if (!availableKeys.length || !residualRows.length) return null;

  const palette = getChartTheme(isDark);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Select model residuals"
        >
          {availableKeys.map((key) => {
            const active = key === effectiveModel;
            const color = getModelColor(key, isDark);
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveModel(key)}
                aria-pressed={active}
                className={`focus-ring-smart inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  active
                    ? "border-[var(--smart-border-luminous)] bg-[var(--smart-bg-elevated)] text-[var(--smart-text-primary)]"
                    : "border-[var(--smart-border-subtle)] bg-transparent text-[var(--smart-text-muted)] opacity-65 hover:opacity-95"
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: active ? color : palette.axis }}
                />
                <span>{getModelLabel(key)}</span>
              </button>
            );
          })}
        </div>
        <span className="text-[11px] text-[var(--smart-text-muted)]">
          Residual = Actual − Predicted
        </span>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={residualRows} margin={{ top: 8, right: 20, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="2 4" stroke={palette.grid} vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11, fill: palette.axis }}
              tickLine={false}
              axisLine={{ stroke: palette.grid }}
              minTickGap={18}
            />
            <YAxis
              domain={["auto", "auto"]}
              tick={{ fontSize: 11, fill: palette.axis }}
              tickLine={false}
              axisLine={false}
              width={52}
            />
            <Tooltip
              cursor={{ stroke: palette.crosshair, strokeWidth: 1, strokeDasharray: "3 3" }}
              content={
                <ResidualTooltip
                  palette={palette}
                  modelLabel={getModelLabel(effectiveModel)}
                />
              }
            />
            <ReferenceLine y={0} stroke={palette.axis} strokeDasharray="3 3" />
            <Bar
              dataKey="error"
              name="Residual"
              isAnimationActive={!prefersReduced}
              animationDuration={550}
            >
              {residualRows.map((entry, idx) => (
                <Cell
                  key={entry.date || idx}
                  fill={entry.error >= 0 ? palette.positive : palette.negative}
                  fillOpacity={0.75}
                />
              ))}
            </Bar>
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
