import { useEffect, useMemo, useState, memo } from "react";
import { useReducedMotion } from "framer-motion";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useOptionalAppStore } from "../../store/AppStore";
import { formatCurrency, formatPercent } from "../../utils/format";
import { getChartTheme, getModelColor, getModelLabel } from "../../utils/modelColors";

function isValidBoundArrays(obj) {
  if (!obj || typeof obj !== "object") return false;
  const { lower, upper } = obj;
  if (!Array.isArray(lower) || !Array.isArray(upper) || !lower.length || !upper.length) {
    return false;
  }
  return lower.some((v, idx) => Number.isFinite(v) && Number.isFinite(upper[idx]));
}

function resolveConfidenceBands(rawIntervals, modelKeys) {
  if (!rawIntervals || typeof rawIntervals !== "object") {
    return { shared: null, perModel: {} };
  }
  if (isValidBoundArrays(rawIntervals)) {
    return { shared: rawIntervals, perModel: {} };
  }
  const perModel = {};
  for (const key of modelKeys) {
    if (isValidBoundArrays(rawIntervals[key])) {
      perModel[key] = rawIntervals[key];
    }
  }
  return { shared: null, perModel };
}

function ForecastTooltip({ active, payload, label, palette, isDark, lastHistoricalClose }: {
  active: boolean;
  payload: any;
  label: string;
  palette: any;
  isDark: boolean;
  lastHistoricalClose: number | null;
}) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  const isFuture = row.__isFuture;
  const histVal = row.historical;

  // Deduplicate model entries (since Area CI + Line share or have sibling entries)
  const modelEntries = payload.filter(
    (entry) =>
      entry.dataKey &&
      entry.dataKey !== "historical" &&
      !String(entry.dataKey).startsWith("ci_") &&
      Number.isFinite(entry.value)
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
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <span className="font-semibold tracking-tight">{label}</span>
        <span
          className="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
          style={{
            backgroundColor: isFuture
              ? isDark
                ? "rgba(34, 211, 238, 0.14)"
                : "rgba(37, 99, 235, 0.1)"
              : isDark
                ? "rgba(148, 163, 184, 0.14)"
                : "rgba(15, 23, 42, 0.06)",
            color: isFuture ? palette.primary : palette.axis,
          }}
        >
          {isFuture ? "Projected" : "Historical"}
        </span>
      </div>

      <div className="space-y-1 tabular-nums">
        {Number.isFinite(histVal) && (
          <p className="flex justify-between gap-4">
            <span style={{ color: palette.actual }} className="font-medium">
              Historical Close
            </span>
            <span className="font-semibold">{formatCurrency(histVal)}</span>
          </p>
        )}

        {isFuture &&
          modelEntries.map((entry) => {
            const key = entry.dataKey;
            const val = entry.value;
            const delta =
              Number.isFinite(lastHistoricalClose) && lastHistoricalClose !== 0
                ? ((val - lastHistoricalClose) / lastHistoricalClose) * 100
                : null;
            const ciRange = row[`ci_${key}`] ?? row.ci_shared;

            return (
              <div key={key} className="space-y-0.5">
                <p className="flex items-center justify-between gap-4">
                  <span style={{ color: getModelColor(key, isDark) }} className="font-medium">
                    {getModelLabel(key)}
                  </span>
                  <span className="font-semibold">
                    {formatCurrency(val)}
                    {delta !== null && (
                      <span
                        className="ml-1.5 text-[11px]"
                        style={{ color: delta >= 0 ? palette.positive : palette.negative }}
                      >
                        ({formatPercent(delta)})
                      </span>
                    )}
                  </span>
                </p>
                {Array.isArray(ciRange) &&
                  Number.isFinite(ciRange[0]) &&
                  Number.isFinite(ciRange[1]) && (
                    <p className="flex justify-between gap-4 text-[11px] opacity-75">
                      <span>95% CI</span>
                      <span>
                        {formatCurrency(ciRange[0])} – {formatCurrency(ciRange[1])}
                      </span>
                    </p>
                  )}
              </div>
            );
          })}
      </div>
    </div>
  );
}

/**
 * Future forecast chart separating historical actuals (solid) from future forecasts (dashed),
 * with interactive keyboard-accessible legend toggles and genuine optional confidence bands.
 */
export const ForecastChart = memo(function ForecastChart({
  futureDates,
  futureForecasts,
  historicalTail = [],
  confidenceIntervals = null,
  futureIntervals = null,
}: {
  futureDates: string[];
  futureForecasts: Record<string, number[]>;
  historicalTail?: { date: string; close: number }[];
  confidenceIntervals?: any;
  futureIntervals?: any;
}): JSX.Element | null {
  const store = useOptionalAppStore();
  const isDark = store?.isDark ?? false;
  const prefersReduced = useReducedMotion();

  const modelKeys = useMemo(
    () => (futureForecasts ? Object.keys(futureForecasts) : []),
    [futureForecasts]
  );

  const [hiddenModels, setHiddenModels] = useState([]);
  const [showHistorical, setShowHistorical] = useState(true);

  useEffect(() => {
    setHiddenModels((prev) => prev.filter((k) => modelKeys.includes(k)));
  }, [modelKeys]);

  const rawIntervals = confidenceIntervals ?? futureIntervals ?? null;
  const { shared: sharedCi, perModel: perModelCi } = useMemo(
    () => resolveConfidenceBands(rawIntervals, modelKeys),
    [rawIntervals, modelKeys]
  );

  const { rows, boundaryDate, lastForecastDate, lastHistoricalClose } = useMemo(() => {
    if (!futureDates?.length || !futureForecasts) {
      return { rows: [], boundaryDate: null, lastForecastDate: null, lastHistoricalClose: null };
    }

    const histRows = (historicalTail || []).map((bar) => ({
      date: bar.date,
      historical: bar.close,
      __isFuture: false,
    }));

    const lastHist = histRows.length ? histRows[histRows.length - 1] : null;
    const anchorClose = Number.isFinite(lastHist?.historical) ? lastHist.historical : null;

    if (lastHist) {
      for (const key of modelKeys) {
        lastHist[key] = lastHist.historical;
      }
    }

    const futureRows = futureDates.map((d, idx) => {
      const point = { date: d, __isFuture: true };
      for (const key of modelKeys) {
        point[key] = futureForecasts[key]?.[idx] ?? null;
        const modelCi = perModelCi[key];
        if (modelCi) {
          const lo = modelCi.lower?.[idx];
          const hi = modelCi.upper?.[idx];
          if (Number.isFinite(lo) && Number.isFinite(hi)) {
            point[`ci_${key}`] = [lo, hi];
          }
        }
      }
      if (sharedCi) {
        const lo = sharedCi.lower?.[idx];
        const hi = sharedCi.upper?.[idx];
        if (Number.isFinite(lo) && Number.isFinite(hi)) {
          point.ci_shared = [lo, hi];
        }
      }
      return point;
    });

    return {
      rows: [...histRows, ...futureRows],
      boundaryDate: futureDates[0],
      lastForecastDate: futureDates[futureDates.length - 1],
      lastHistoricalClose: anchorClose,
    };
  }, [futureDates, futureForecasts, historicalTail, modelKeys, perModelCi, sharedCi]);

  if (!futureDates?.length || !futureForecasts || !rows.length) return null;

  const palette = useMemo(() => getChartTheme(isDark), [isDark]);
  const visibleModelKeys = modelKeys.filter((k) => !hiddenModels.includes(k));

  const toggleModel = (key) => {
    setHiddenModels((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  return (
    <div className="space-y-3" style={{ margin: "0 -1rem", marginBottom: "-1rem" }}>
      {/* Keyboard-Accessible Legend Chips */}
      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Toggle forecast series"
      >
        {historicalTail.length > 0 && (
          <button
            type="button"
            onClick={() => setShowHistorical((prev) => !prev)}
            aria-pressed={showHistorical}
            className={`focus-ring-smart inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
              showHistorical
                ? "border-[var(--smart-border-luminous)] bg-[var(--smart-bg-elevated)] text-[var(--smart-text-primary)]"
                : "border-[var(--smart-border-subtle)] bg-transparent text-[var(--smart-text-muted)] opacity-60"
            }`}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: showHistorical ? palette.actual : palette.axis }}
            />
            <span>Actual Historical Close</span>
          </button>
        )}

        {modelKeys.map((key) => {
          const active = !hiddenModels.includes(key);
          const color = getModelColor(key, isDark);
          return (
            <button
              key={key}
              type="button"
              onClick={() => toggleModel(key)}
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

      <div className="h-80 w-full sm:h-96" style={{ marginTop: "0.5rem" }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={rows} margin={{ top: 16, right: 20, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="2 4" stroke={palette.grid} vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11, fill: palette.axis }}
              tickLine={false}
              axisLine={{ stroke: palette.grid }}
              minTickGap={22}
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
              content={
                <ForecastTooltip
                  palette={palette}
                  isDark={isDark}
                  lastHistoricalClose={lastHistoricalClose}
                />
              }
            />
            <ReferenceArea
              x1={boundaryDate}
              x2={lastForecastDate}
              fill={palette.forecastArea}
              fillOpacity={isDark ? 0.09 : 0.06}
              stroke={palette.forecastStroke}
              strokeOpacity={0.2}
              strokeDasharray="3 3"
              ifOverflow="extendDomain"
            />
            {historicalTail.length > 0 && showHistorical && (
              <ReferenceLine
                x={boundaryDate}
                stroke={palette.axis}
                strokeDasharray="3 3"
                label={{
                  value: "Forecast Start",
                  position: "top",
                  fill: palette.axis,
                  fontSize: 11,
                }}
              />
            )}

            {/* Optional genuine Confidence Interval Bands (only when genuinely supplied) */}
            {sharedCi && (
              <Area
                type="monotone"
                dataKey="ci_shared"
                name="Confidence Interval"
                stroke="none"
                fill={palette.forecastArea}
                fillOpacity={0.14}
                isAnimationActive={false}
              />
            )}
            {visibleModelKeys.map((key) =>
              perModelCi[key] ? (
                <Area
                  key={`ci-${key}`}
                  type="monotone"
                  dataKey={`ci_${key}`}
                  name={`${getModelLabel(key)} CI`}
                  stroke="none"
                  fill={getModelColor(key, isDark)}
                  fillOpacity={0.14}
                  isAnimationActive={false}
                />
              ) : null
            )}

            {historicalTail.length > 0 && showHistorical && (
              <Line
                type="monotone"
                dataKey="historical"
                name="Actual Historical Close"
                stroke={palette.actual}
                strokeWidth={2.4}
                dot={false}
                isAnimationActive={!prefersReduced}
                animationDuration={650}
              />
            )}

            {visibleModelKeys.map((key) => (
              <Line
                key={key}
                type="monotone"
                dataKey={key}
                name={`${getModelLabel(key)} (Forecast)`}
                stroke={getModelColor(key, isDark)}
                strokeDasharray="6 4"
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
                isAnimationActive={!prefersReduced}
                animationDuration={750}
              />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
});
