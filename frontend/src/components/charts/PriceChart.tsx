import { useEffect, useId, useMemo, useState, memo } from "react";
import { useReducedMotion } from "framer-motion";
import {
  Area,
  Bar,
  Brush,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useOptionalAppStore } from "../../store/AppStore";
import { formatCurrency, formatPercent, formatVolume } from "../../utils/format";
import { enrichPriceSeries } from "../../utils/indicators";
import { getChartTheme } from "../../utils/modelColors";

const INDICATOR_DEFS = [
  { key: "sma20", label: "SMA 20", dash: undefined },
  { key: "sma50", label: "SMA 50", dash: "4 4" },
  { key: "ema12", label: "EMA 12", dash: undefined },
  { key: "ema26", label: "EMA 26", dash: "5 3" },
];

const DEFAULT_INDICATORS = ["sma20", "sma50"];

/**
 * Custom SVG candlestick bar shape rendered from Recharts `[low, high]` range coordinates.
 */
function CandlestickShape({ x, y, width, height, payload, isDark }: { x: number; y: number; width: number; height: number; payload: any; isDark: boolean }) {
  if (
    !payload ||
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(width) ||
    !Number.isFinite(height)
  ) {
    return null;
  }

  const { open, high, low, close } = payload;
  if (
    !Number.isFinite(open) ||
    !Number.isFinite(high) ||
    !Number.isFinite(low) ||
    !Number.isFinite(close)
  ) {
    return null;
  }

  const isBull = close >= open;
  const color = isBull
    ? isDark
      ? "#34d399"
      : "#059669"
    : isDark
      ? "#fb7185"
      : "#e11d48";

  const safeHeight = Math.max(height, 1);
  const range = high - low;
  const openY = range > 0 ? y + ((high - open) / range) * safeHeight : y;
  const closeY = range > 0 ? y + ((high - close) / range) * safeHeight : y;

  const bodyTop = Math.min(openY, closeY);
  const bodyHeight = Math.max(Math.abs(closeY - openY), 1.5);
  const wickX = x + width / 2;
  const candleWidth = Math.max(Math.min(width * 0.7, 14), 3);
  const candleX = wickX - candleWidth / 2;

  return (
    <g>
      <line
        x1={wickX}
        y1={y}
        x2={wickX}
        y2={y + safeHeight}
        stroke={color}
        strokeWidth={1.25}
      />
      <rect
        x={candleX}
        y={bodyTop}
        width={candleWidth}
        height={bodyHeight}
        fill={color}
        rx={1}
      />
    </g>
  );
}

/**
 * Custom SVG OHLC tick-bar shape: vertical high-low stem + left open tick + right close tick.
 */
function OhlcBarShape({ x, y, width, height, payload, isDark }: { x: number; y: number; width: number; height: number; payload: any; isDark: boolean }) {
  if (
    !payload ||
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(width) ||
    !Number.isFinite(height)
  ) {
    return null;
  }

  const { open, high, low, close } = payload;
  if (
    !Number.isFinite(open) ||
    !Number.isFinite(high) ||
    !Number.isFinite(low) ||
    !Number.isFinite(close)
  ) {
    return null;
  }

  const isBull = close >= open;
  const color = isBull
    ? isDark
      ? "#34d399"
      : "#059669"
    : isDark
      ? "#fb7185"
      : "#e11d48";

  const safeHeight = Math.max(height, 1);
  const range = high - low;
  const openY = range > 0 ? y + ((high - open) / range) * safeHeight : y;
  const closeY = range > 0 ? y + ((high - close) / range) * safeHeight : y;

  const stemX = x + width / 2;
  const tickHalf = Math.max(Math.min(width * 0.42, 7), 2.5);

  return (
    <g>
      <line
        x1={stemX}
        y1={y}
        x2={stemX}
        y2={y + safeHeight}
        stroke={color}
        strokeWidth={1.5}
      />
      <line
        x1={stemX - tickHalf}
        y1={openY}
        x2={stemX}
        y2={openY}
        stroke={color}
        strokeWidth={1.5}
      />
      <line
        x1={stemX}
        y1={closeY}
        x2={stemX + tickHalf}
        y2={closeY}
        stroke={color}
        strokeWidth={1.5}
      />
    </g>
  );
}

/**
 * Theme-aware tooltip displaying OHLC/Close, daily & cumulative returns, active indicators, and Volume.
 */
function PriceTooltip({
  active,
  payload,
  label,
  palette,
  chartType,
  showVolume,
  activeIndicators,
  isDark,
}: {
  active: boolean;
  payload: any;
  label: string;
  palette: any;
  chartType: string;
  showVolume: boolean;
  activeIndicators: any[];
  isDark: boolean;
}) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  const isOhlc = chartType === "candlestick" || chartType === "ohlc";
  const isBull = Number.isFinite(row.close) && Number.isFinite(row.open) && row.close >= row.open;
  const ohlcAccent = isBull
    ? isDark
      ? "text-emerald-400"
      : "text-emerald-600"
    : isDark
      ? "text-rose-400"
      : "text-rose-600";

  const dailyPct = row.dailyPctChange;
  const cumPct = row.cumulativeReturnPct;

  return (
    <div
      style={{
        backgroundColor: palette.tooltipBg,
        borderColor: palette.tooltipBorder,
        color: palette.tooltipText,
      }}
      className="min-w-[190px] rounded-xl border px-3 py-2.5 text-xs shadow-xl"
    >
      <p className="mb-1.5 font-semibold tracking-tight">{label}</p>
      <div className="space-y-0.5 tabular-nums">
        {isOhlc ? (
          <>
            <p className="flex justify-between gap-4">
              <span className="opacity-75">Open</span>
              <span className={`font-medium ${ohlcAccent}`}>{formatCurrency(row.open)}</span>
            </p>
            <p className="flex justify-between gap-4">
              <span className="opacity-75">High</span>
              <span className="font-medium">{formatCurrency(row.high)}</span>
            </p>
            <p className="flex justify-between gap-4">
              <span className="opacity-75">Low</span>
              <span className="font-medium">{formatCurrency(row.low)}</span>
            </p>
            <p className="flex justify-between gap-4">
              <span className="opacity-75">Close</span>
              <span className={`font-semibold ${ohlcAccent}`}>{formatCurrency(row.close)}</span>
            </p>
          </>
        ) : (
          <p className="flex justify-between gap-4">
            <span style={{ color: palette.primary }} className="font-medium">
              Close
            </span>
            <span className="font-semibold">{formatCurrency(row.close)}</span>
          </p>
        )}

        {Number.isFinite(dailyPct) && (
          <p className="flex justify-between gap-4">
            <span className="opacity-75">Daily Change</span>
            <span
              className="font-medium"
              style={{ color: dailyPct >= 0 ? palette.positive : palette.negative }}
            >
              {formatPercent(dailyPct)}
            </span>
          </p>
        )}

        {Number.isFinite(cumPct) && (
          <p className="flex justify-between gap-4">
            <span className="opacity-75">Period Return</span>
            <span
              className="font-medium"
              style={{ color: cumPct >= 0 ? palette.positive : palette.negative }}
            >
              {formatPercent(cumPct)}
            </span>
          </p>
        )}

        {INDICATOR_DEFS.map((ind) => {
          if (!activeIndicators.includes(ind.key) || !Number.isFinite(row[ind.key])) {
            return null;
          }
          return (
            <p key={ind.key} className="flex justify-between gap-4">
              <span style={{ color: palette[ind.key] }}>{ind.label}</span>
              <span>{formatCurrency(row[ind.key])}</span>
            </p>
          );
        })}

        {showVolume && Number.isFinite(row.volume) && (
          <p className="mt-1 flex justify-between gap-4 border-t border-slate-200/60 pt-1 opacity-85 dark:border-slate-700/60">
            <span>Volume</span>
            <span>{formatVolume(row.volume)}</span>
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Theme-aware price chart with Line, Candlestick, and OHLC modes,
 * keyboard-accessible interactive legend, controlled/uncontrolled indicators, and zoom brush.
 */
export const PriceChart = memo(function PriceChart({
  data,
  showVolume = true,
  showBrush = true,
  chartType = "line",
  visibleIndicators,
  onToggleIndicator,
  onToggleVolume,
}: {
  data: any[];
  showVolume?: boolean;
  showBrush?: boolean;
  chartType?: string;
  visibleIndicators?: string[];
  onToggleIndicator?: (key: string) => void;
  onToggleVolume?: () => void;
}) {
  const store = useOptionalAppStore();
  const isDark = store?.isDark ?? false;
  const prefersReduced = useReducedMotion();
  const rawId = useId();
  const gradId = `priceArea-${rawId.replace(/:/g, "")}`;

  const [localIndicators, setLocalIndicators] = useState(DEFAULT_INDICATORS);
  const [showPrimary, setShowPrimary] = useState(true);
  const [localShowVolume, setLocalShowVolume] = useState(showVolume);

  useEffect(() => {
    setLocalShowVolume(showVolume);
  }, [showVolume]);

  const activeIndicators = useMemo(() => {
    if (Array.isArray(visibleIndicators)) return visibleIndicators;
    return localIndicators;
  }, [visibleIndicators, localIndicators]);

  const effectiveShowVolume =
    typeof onToggleVolume === "function" ? showVolume : localShowVolume;

  const isOhlcMode = chartType === "candlestick" || chartType === "ohlc";

  const chartData = useMemo(() => {
    if (!Array.isArray(data) || data.length === 0) return [];
    const enriched = enrichPriceSeries(data);
    if (!isOhlcMode) return enriched;
    return enriched.map((bar) => ({
      ...bar,
      candleRange:
        Number.isFinite(bar.low) && Number.isFinite(bar.high)
          ? [bar.low, bar.high]
          : undefined,
    }));
  }, [data, isOhlcMode]);

  if (!chartData.length) return null;

  const palette = useMemo(() => getChartTheme(isDark), [isDark]);

  const handleToggleIndicator = (key) => {
    if (typeof onToggleIndicator === "function") {
      onToggleIndicator(key);
    } else {
      setLocalIndicators((prev) =>
        prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
      );
    }
  };

  const handleToggleVolume = () => {
    if (typeof onToggleVolume === "function") {
      onToggleVolume();
    } else {
      setLocalShowVolume((prev) => !prev);
    }
  };

  return (
    <div className="space-y-3" style={{ margin: "0 -1rem", marginBottom: "-1rem" }}>
      {/* Keyboard-Accessible Interactive Legend */}
      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Toggle chart series and technical overlays"
      >
        <button
          type="button"
          onClick={() => setShowPrimary((prev) => !prev)}
          aria-pressed={showPrimary}
          className={`focus-ring-smart inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
            showPrimary
              ? "border-[var(--smart-border-luminous)] bg-[var(--smart-bg-elevated)] text-[var(--smart-text-primary)]"
              : "border-[var(--smart-border-subtle)] bg-transparent text-[var(--smart-text-muted)] opacity-60"
          }`}
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{
              backgroundColor: showPrimary
                ? isOhlcMode
                  ? palette.positive
                  : palette.primary
                : palette.axis,
            }}
          />
          <span>{isOhlcMode ? "OHLC" : "Close"}</span>
        </button>

        {INDICATOR_DEFS.map((ind) => {
          const active = activeIndicators.includes(ind.key);
          const color = palette[ind.key];
          return (
            <button
              key={ind.key}
              type="button"
              onClick={() => handleToggleIndicator(ind.key)}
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
              <span>{ind.label}</span>
            </button>
          );
        })}

        {(showVolume || typeof onToggleVolume === "function") && (
          <button
            type="button"
            onClick={handleToggleVolume}
            aria-pressed={effectiveShowVolume}
            className={`focus-ring-smart inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
              effectiveShowVolume
                ? "border-[var(--smart-border-luminous)] bg-[var(--smart-bg-elevated)] text-[var(--smart-text-primary)]"
                : "border-[var(--smart-border-subtle)] bg-transparent text-[var(--smart-text-muted)] opacity-60 hover:opacity-90"
            }`}
          >
            <span
              className="h-2 w-2 rounded-sm"
              style={{
                backgroundColor: effectiveShowVolume ? palette.volume : palette.axis,
              }}
            />
            <span>Volume</span>
          </button>
        )}
      </div>

      <div className="h-80 w-full sm:h-96" style={{ marginTop: "0.5rem" }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 8 }}>
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={palette.primary} stopOpacity={isDark ? 0.34 : 0.22} />
                <stop offset="55%" stopColor={palette.primary} stopOpacity={isDark ? 0.12 : 0.07} />
                <stop offset="100%" stopColor={palette.primary} stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="2 4" stroke={palette.grid} vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11, fill: palette.axis }}
              tickLine={false}
              axisLine={{ stroke: palette.grid }}
              minTickGap={28}
            />
            <YAxis
              yAxisId="price"
              domain={["auto", "auto"]}
              tick={{ fontSize: 11, fill: palette.axis }}
              tickLine={false}
              axisLine={false}
              width={56}
            />
            {effectiveShowVolume && (
              <YAxis yAxisId="vol" orientation="right" hide domain={[0, "dataMax * 4"]} />
            )}
            <Tooltip
              cursor={{ stroke: palette.crosshair, strokeWidth: 1, strokeDasharray: "3 3" }}
              content={
                <PriceTooltip
                  palette={palette}
                  chartType={chartType}
                  showVolume={effectiveShowVolume}
                  activeIndicators={activeIndicators}
                  isDark={isDark}
                />
              }
            />

            {effectiveShowVolume && (
              <Bar
                yAxisId="vol"
                dataKey="volume"
                name="Volume"
                fill={palette.volume}
                opacity={0.45}
                radius={[2, 2, 0, 0]}
                isAnimationActive={!prefersReduced}
                animationDuration={500}
              />
            )}

            {showPrimary &&
              (chartType === "candlestick" ? (
                <Bar
                  yAxisId="price"
                  dataKey="candleRange"
                  name="OHLC"
                  fill={palette.positive}
                  shape={<CandlestickShape isDark={isDark} />}
                  isAnimationActive={!prefersReduced}
                  animationDuration={500}
                />
              ) : chartType === "ohlc" ? (
                <Bar
                  yAxisId="price"
                  dataKey="candleRange"
                  name="OHLC"
                  fill={palette.positive}
                  shape={<OhlcBarShape isDark={isDark} />}
                  isAnimationActive={!prefersReduced}
                  animationDuration={500}
                />
              ) : (
                <Area
                  yAxisId="price"
                  type="monotone"
                  dataKey="close"
                  name="Close"
                  stroke={palette.primary}
                  fill={`url(#${gradId})`}
                  fillOpacity={1}
                  dot={false}
                  strokeWidth={2.2}
                  isAnimationActive={!prefersReduced}
                  animationDuration={650}
                />
              ))}

            {INDICATOR_DEFS.map((ind) =>
              activeIndicators.includes(ind.key) ? (
                <Line
                  key={ind.key}
                  yAxisId="price"
                  type="monotone"
                  dataKey={ind.key}
                  name={ind.label}
                  stroke={palette[ind.key]}
                  strokeDasharray={ind.dash}
                  dot={false}
                  strokeWidth={1.6}
                  connectNulls={false}
                  isAnimationActive={!prefersReduced}
                  animationDuration={650}
                />
              ) : null
            )}

            {showBrush && chartData.length > 30 && (
              <Brush
                dataKey="date"
                height={22}
                stroke={palette.primary}
                fill={isDark ? "#0f172a" : "#f8fafc"}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
});
