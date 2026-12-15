import { useId, useMemo } from "react";
import { useReducedMotion } from "framer-motion";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useOptionalAppStore } from "../../store/AppStore";
import { formatSignedNumber } from "../../utils/format";
import { getChartTheme } from "../../utils/modelColors";

function SentimentTooltip({ active, payload, label, palette }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  const score = row.score;
  const bias =
    Number.isFinite(score) && score > 0.05
      ? "Positive"
      : Number.isFinite(score) && score < -0.05
        ? "Negative"
        : "Neutral";

  return (
    <div
      style={{
        backgroundColor: palette.tooltipBg,
        borderColor: palette.tooltipBorder,
        color: palette.tooltipText,
      }}
      className="min-w-[175px] rounded-xl border px-3 py-2 text-xs shadow-xl"
    >
      <p className="mb-1 font-semibold tracking-tight">{label}</p>
      <div className="space-y-0.5 tabular-nums">
        <p className="flex justify-between gap-4">
          <span style={{ color: palette.primary }}>Net Sentiment</span>
          <span
            className="font-semibold"
            style={{
              color:
                Number.isFinite(score) && score >= 0 ? palette.positive : palette.negative,
            }}
          >
            {formatSignedNumber(score, 3)}
          </span>
        </p>
        <p className="flex justify-between gap-4 opacity-80">
          <span>Signal</span>
          <span>{bias}</span>
        </p>
        {Number.isFinite(row.articleCount) && (
          <p className="flex justify-between gap-4 opacity-80">
            <span>Articles</span>
            <span>{row.articleCount}</span>
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Daily aggregated FinBERT sentiment trend chart.
 * Normalizes `meanScore ?? netScore` so both live backend payloads and test mocks plot cleanly.
 */
export function SentimentChart({ daily }) {
  const store = useOptionalAppStore();
  const isDark = store?.isDark ?? false;
  const prefersReduced = useReducedMotion();
  const rawId = useId();
  const gradId = `sentimentArea-${rawId.replace(/:/g, "")}`;

  const chartData = useMemo(() => {
    if (!Array.isArray(daily) || daily.length === 0) return [];
    return daily.map((d) => ({
      ...d,
      score: d?.meanScore ?? d?.netScore ?? null,
    }));
  }, [daily]);

  if (!chartData.length) return null;

  const palette = getChartTheme(isDark);

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={palette.primary} stopOpacity={isDark ? 0.42 : 0.32} />
              <stop offset="95%" stopColor={palette.primary} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="2 4" stroke={palette.grid} vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: palette.axis }}
            tickLine={false}
            axisLine={{ stroke: palette.grid }}
            minTickGap={16}
          />
          <YAxis
            domain={[-1, 1]}
            tick={{ fontSize: 11, fill: palette.axis }}
            tickLine={false}
            axisLine={false}
            width={42}
          />
          <ReferenceLine
            y={0}
            stroke={palette.axis}
            strokeWidth={1.25}
            strokeDasharray="3 3"
          />
          <Tooltip
            cursor={{ stroke: palette.crosshair, strokeWidth: 1, strokeDasharray: "3 3" }}
            content={<SentimentTooltip palette={palette} />}
          />
          <Area
            type="monotone"
            dataKey="score"
            name="Daily Net Sentiment"
            stroke={palette.primary}
            fill={`url(#${gradId})`}
            fillOpacity={1}
            strokeWidth={2.2}
            dot={chartData.length <= 12 ? { r: 3 } : false}
            activeDot={{ r: 5 }}
            isAnimationActive={!prefersReduced}
            animationDuration={650}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
