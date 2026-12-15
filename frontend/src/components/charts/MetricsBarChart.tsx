import { useMemo, useState } from "react";
import { useReducedMotion } from "framer-motion";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useOptionalAppStore } from "../../store/AppStore";
import { formatNumber } from "../../utils/format";
import { getChartTheme, getModelLabel } from "../../utils/modelColors";

function MetricsTooltip({ active, payload, label, palette }) {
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
      className="min-w-[180px] rounded-xl border px-3 py-2.5 text-xs shadow-xl"
    >
      <p className="mb-1.5 font-semibold tracking-tight">{label}</p>
      <div className="space-y-0.5 tabular-nums">
        {payload.map((entry) => (
          <p key={entry.dataKey} className="flex justify-between gap-4">
            <span style={{ color: entry.color }} className="font-medium">
              {entry.name}
            </span>
            <span className="font-semibold">
              {entry.dataKey === "MAPE"
                ? row.hasMape
                  ? `${formatNumber(entry.value, 2)}%`
                  : "—"
                : formatNumber(entry.value, 4)}
            </span>
          </p>
        ))}
      </div>
    </div>
  );
}

/**
 * Grouped bar chart comparing MAE, RMSE, and MAPE across models with interactive legend.
 */
export function MetricsBarChart({ rows }) {
  const store = useOptionalAppStore();
  const isDark = store?.isDark ?? false;
  const prefersReduced = useReducedMotion();
  const [visibleMetrics, setVisibleMetrics] = useState(["MAE", "RMSE", "MAPE"]);

  const data = useMemo(() => {
    if (!rows?.length) return [];
    return rows.map((r) => ({
      model: getModelLabel(r.model),
      MAE: Number.isFinite(r.mae) ? Number(r.mae.toFixed(4)) : 0,
      RMSE: Number.isFinite(r.rmse) ? Number(r.rmse.toFixed(4)) : 0,
      MAPE: r.mape !== null && r.mape !== undefined && Number.isFinite(r.mape)
        ? Number(r.mape.toFixed(2))
        : 0,
      hasMape: r.mape !== null && r.mape !== undefined && Number.isFinite(r.mape),
    }));
  }, [rows]);

  if (!data.length) return null;

  const palette = getChartTheme(isDark);
  const metricSeries = [
    { key: "MAE", label: "MAE", color: palette.primary },
    { key: "RMSE", label: "RMSE", color: palette.positive },
    { key: "MAPE", label: "MAPE (%)", color: palette.sma50 },
  ];

  const toggleMetric = (key) => {
    setVisibleMetrics((prev) => {
      if (prev.includes(key)) {
        return prev.length > 1 ? prev.filter((item) => item !== key) : prev;
      }
      return [...prev, key];
    });
  };

  return (
    <div className="space-y-3">
      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Toggle error metrics"
      >
        {metricSeries.map((item) => {
          const active = visibleMetrics.includes(item.key);
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => toggleMetric(item.key)}
              aria-pressed={active}
              className={`focus-ring-smart inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                active
                  ? "border-[var(--smart-border-luminous)] bg-[var(--smart-bg-elevated)] text-[var(--smart-text-primary)]"
                  : "border-[var(--smart-border-subtle)] bg-transparent text-[var(--smart-text-muted)] opacity-60 hover:opacity-90"
              }`}
            >
              <span
                className="h-2 w-2 rounded-sm"
                style={{ backgroundColor: active ? item.color : palette.axis }}
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="2 4" stroke={palette.grid} vertical={false} />
            <XAxis
              dataKey="model"
              tick={{ fontSize: 11, fill: palette.axis }}
              tickLine={false}
              axisLine={{ stroke: palette.grid }}
            />
            <YAxis
              tick={{ fontSize: 11, fill: palette.axis }}
              tickLine={false}
              axisLine={false}
              width={48}
            />
            <Tooltip
              cursor={{
                fill: isDark ? "rgba(148, 163, 184, 0.08)" : "rgba(15, 23, 42, 0.04)",
              }}
              content={<MetricsTooltip palette={palette} />}
            />
            {metricSeries.map((item) =>
              visibleMetrics.includes(item.key) ? (
                <Bar
                  key={item.key}
                  dataKey={item.key}
                  name={item.label}
                  fill={item.color}
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={!prefersReduced}
                  animationDuration={600}
                />
              ) : null
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
