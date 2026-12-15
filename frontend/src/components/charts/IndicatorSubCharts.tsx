import { useId, useMemo, useState } from "react";
import { useReducedMotion } from "framer-motion";
import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useOptionalAppStore } from "../../store/AppStore";
import { formatNumber, formatPercent } from "../../utils/format";
import { enrichPriceSeries } from "../../utils/indicators";
import { getChartTheme } from "../../utils/modelColors";

const TABS = [
  { id: "rsi", label: "RSI (14)" },
  { id: "macd", label: "MACD (12, 26, 9)" },
  { id: "volatility", label: "Volatility & Returns" },
];

function RsiTooltip({ active, payload, label, palette }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  const rsi = row.rsi14;
  const zone =
    Number.isFinite(rsi) && rsi >= 70
      ? "Overbought"
      : Number.isFinite(rsi) && rsi <= 30
        ? "Oversold"
        : "Neutral";

  return (
    <div
      style={{
        backgroundColor: palette.tooltipBg,
        borderColor: palette.tooltipBorder,
        color: palette.tooltipText,
      }}
      className="rounded-xl border px-3 py-2 text-xs shadow-xl"
    >
      <p className="mb-1 font-semibold">{label}</p>
      <div className="space-y-0.5 tabular-nums">
        <p className="flex justify-between gap-4">
          <span style={{ color: palette.primary }}>RSI (14)</span>
          <span className="font-semibold">{formatNumber(rsi, 1)}</span>
        </p>
        {Number.isFinite(rsi) && (
          <p className="flex justify-between gap-4 opacity-80">
            <span>Regime</span>
            <span>{zone}</span>
          </p>
        )}
      </div>
    </div>
  );
}

function MacdTooltip({ active, payload, label, palette }) {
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
      className="rounded-xl border px-3 py-2 text-xs shadow-xl"
    >
      <p className="mb-1 font-semibold">{label}</p>
      <div className="space-y-0.5 tabular-nums">
        <p className="flex justify-between gap-4">
          <span style={{ color: palette.macd }}>MACD</span>
          <span className="font-semibold">{formatNumber(row.macd, 3)}</span>
        </p>
        <p className="flex justify-between gap-4">
          <span style={{ color: palette.macdSignal }}>Signal</span>
          <span className="font-medium">{formatNumber(row.macdSignal, 3)}</span>
        </p>
        <p className="flex justify-between gap-4">
          <span className="opacity-75">Histogram</span>
          <span
            className="font-medium"
            style={{
              color:
                Number.isFinite(row.macdHistogram) && row.macdHistogram >= 0
                  ? palette.positive
                  : palette.negative,
            }}
          >
            {formatNumber(row.macdHistogram, 3)}
          </span>
        </p>
      </div>
    </div>
  );
}

function VolatilityTooltip({ active, payload, label, palette }) {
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
      className="rounded-xl border px-3 py-2 text-xs shadow-xl"
    >
      <p className="mb-1 font-semibold">{label}</p>
      <div className="space-y-0.5 tabular-nums">
        <p className="flex justify-between gap-4">
          <span style={{ color: palette.indigo }}>20d Ann. Vol</span>
          <span className="font-semibold">{formatPercent(row.volatilityPct, 2)}</span>
        </p>
        <p className="flex justify-between gap-4">
          <span style={{ color: palette.primary }}>Cumulative Return</span>
          <span
            className="font-medium"
            style={{
              color:
                Number.isFinite(row.cumulativeReturnPct) && row.cumulativeReturnPct >= 0
                  ? palette.positive
                  : palette.negative,
            }}
          >
            {formatPercent(row.cumulativeReturnPct, 2)}
          </span>
        </p>
        <p className="flex justify-between gap-4">
          <span className="opacity-75">Daily Change</span>
          <span
            className="font-medium"
            style={{
              color:
                Number.isFinite(row.dailyPctChange) && row.dailyPctChange >= 0
                  ? palette.positive
                  : palette.negative,
            }}
          >
            {formatPercent(row.dailyPctChange, 2)}
          </span>
        </p>
      </div>
    </div>
  );
}

/**
 * Technical Sub-Charts Panel: RSI-14, MACD (12, 26, 9), and 20d Annualized Volatility + Returns.
 */
export function IndicatorSubCharts({ data, activeTab, onTabChange }) {
  const store = useOptionalAppStore();
  const isDark = store?.isDark ?? false;
  const prefersReduced = useReducedMotion();
  const rawId = useId();
  const safeId = rawId.replace(/:/g, "");

  const [localTab, setLocalTab] = useState(activeTab || "rsi");
  const currentTab = typeof onTabChange === "function" ? activeTab || "rsi" : localTab;

  const enriched = useMemo(() => {
    if (!Array.isArray(data) || data.length === 0) return [];
    return enrichPriceSeries(data).map((bar) => ({
      ...bar,
      volatilityPct:
        typeof bar.volatility20 === "number" && Number.isFinite(bar.volatility20)
          ? bar.volatility20 * 100
          : null,
    }));
  }, [data]);

  const hasRsi = useMemo(
    () => enriched.some((bar) => typeof bar.rsi14 === "number" && Number.isFinite(bar.rsi14)),
    [enriched]
  );

  const hasMacd = useMemo(
    () => enriched.some((bar) => typeof bar.macd === "number" && Number.isFinite(bar.macd)),
    [enriched]
  );

  const hasVolatilityOrReturns = useMemo(
    () =>
      enriched.some(
        (bar) =>
          Number.isFinite(bar.volatilityPct) ||
          Number.isFinite(bar.cumulativeReturnPct) ||
          Number.isFinite(bar.dailyPctChange)
      ),
    [enriched]
  );

  if (!enriched.length) return null;

  const palette = getChartTheme(isDark);

  const handleSelectTab = (tabId) => {
    if (typeof onTabChange === "function") {
      onTabChange(tabId);
    } else {
      setLocalTab(tabId);
    }
  };

  return (
    <div className="smart-card-surface rounded-xl p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[var(--smart-text-primary)]">
            Technical Indicators &amp; Volatility
          </h3>
          <p className="text-xs text-[var(--smart-text-muted)]">
            Derived strictly from historical OHLCV observations
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Technical indicator sub-charts"
          className="inline-flex rounded-lg border border-[var(--smart-border-subtle)] bg-[var(--smart-bg-elevated)] p-0.5"
        >
          {TABS.map((tab) => {
            const selected = currentTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => handleSelectTab(tab.id)}
                className={`focus-ring-smart rounded-md px-3 py-1 text-xs font-semibold transition ${
                  selected
                    ? "bg-[var(--smart-accent-primary)] text-white shadow-xs dark:text-slate-950"
                    : "text-[var(--smart-text-secondary)] hover:text-[var(--smart-text-primary)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {currentTab === "rsi" && (
        <div>
          {!hasRsi ? (
            <p className="py-12 text-center text-xs text-[var(--smart-text-muted)]">
              Insufficient price bars to display RSI (14).
            </p>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={enriched} margin={{ top: 8, right: 20, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id={`rsiFill-${safeId}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={palette.primary} stopOpacity={0.28} />
                      <stop offset="95%" stopColor={palette.primary} stopOpacity={0.02} />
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
                    domain={[0, 100]}
                    ticks={[30, 50, 70]}
                    tick={{ fontSize: 11, fill: palette.axis }}
                    tickLine={false}
                    axisLine={false}
                    width={42}
                  />
                  <Tooltip
                    cursor={{ stroke: palette.crosshair, strokeWidth: 1, strokeDasharray: "3 3" }}
                    content={<RsiTooltip palette={palette} />}
                  />
                  <ReferenceLine
                    y={70}
                    stroke={palette.negative}
                    strokeDasharray="4 4"
                    label={{
                      value: "70 Overbought",
                      position: "insideTopRight",
                      fill: palette.negative,
                      fontSize: 10,
                    }}
                  />
                  <ReferenceLine
                    y={30}
                    stroke={palette.positive}
                    strokeDasharray="4 4"
                    label={{
                      value: "30 Oversold",
                      position: "insideBottomRight",
                      fill: palette.positive,
                      fontSize: 10,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="rsi14"
                    name="RSI (14)"
                    stroke={palette.primary}
                    fill={`url(#rsiFill-${safeId})`}
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={!prefersReduced}
                    animationDuration={550}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {currentTab === "macd" && (
        <div>
          {!hasMacd ? (
            <p className="py-12 text-center text-xs text-[var(--smart-text-muted)]">
              Insufficient price bars for MACD (12, 26, 9) — at least 26 trading days are required.
            </p>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={enriched} margin={{ top: 8, right: 20, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="2 4" stroke={palette.grid} vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: palette.axis }}
                    tickLine={false}
                    axisLine={{ stroke: palette.grid }}
                    minTickGap={28}
                  />
                  <YAxis
                    domain={["auto", "auto"]}
                    tick={{ fontSize: 11, fill: palette.axis }}
                    tickLine={false}
                    axisLine={false}
                    width={48}
                  />
                  <Tooltip
                    cursor={{ stroke: palette.crosshair, strokeWidth: 1, strokeDasharray: "3 3" }}
                    content={<MacdTooltip palette={palette} />}
                  />
                  <ReferenceLine y={0} stroke={palette.axis} strokeDasharray="3 3" />
                  <Bar
                    dataKey="macdHistogram"
                    name="Histogram"
                    isAnimationActive={!prefersReduced}
                    animationDuration={500}
                  >
                    {enriched.map((entry, idx) => (
                      <Cell
                        key={entry.date || idx}
                        fill={
                          typeof entry.macdHistogram === "number" && entry.macdHistogram >= 0
                            ? palette.positive
                            : palette.negative
                        }
                        fillOpacity={0.65}
                      />
                    ))}
                  </Bar>
                  <Line
                    type="monotone"
                    dataKey="macd"
                    name="MACD"
                    stroke={palette.macd}
                    dot={false}
                    strokeWidth={1.8}
                    isAnimationActive={!prefersReduced}
                    animationDuration={600}
                  />
                  <Line
                    type="monotone"
                    dataKey="macdSignal"
                    name="Signal"
                    stroke={palette.macdSignal}
                    dot={false}
                    strokeWidth={1.6}
                    strokeDasharray="4 3"
                    isAnimationActive={!prefersReduced}
                    animationDuration={600}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {currentTab === "volatility" && (
        <div>
          {!hasVolatilityOrReturns ? (
            <p className="py-12 text-center text-xs text-[var(--smart-text-muted)]">
              Insufficient price bars to display volatility and cumulative returns.
            </p>
          ) : (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium text-[var(--smart-text-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: palette.primary }}
                  />
                  Cumulative Return (%)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: palette.indigo }}
                  />
                  20d Annualized Volatility (%)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-sm"
                    style={{ backgroundColor: palette.volume }}
                  />
                  Daily % Change
                </span>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={enriched}
                    margin={{ top: 8, right: 20, left: 0, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id={`cumRet-${safeId}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={palette.primary} stopOpacity={0.22} />
                        <stop offset="95%" stopColor={palette.primary} stopOpacity={0.01} />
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
                      yAxisId="ret"
                      domain={["auto", "auto"]}
                      tickFormatter={(v) => `${v}%`}
                      tick={{ fontSize: 11, fill: palette.axis }}
                      tickLine={false}
                      axisLine={false}
                      width={50}
                    />
                    <YAxis
                      yAxisId="vol"
                      orientation="right"
                      domain={[0, "auto"]}
                      tickFormatter={(v) => `${v}%`}
                      tick={{ fontSize: 11, fill: palette.axis }}
                      tickLine={false}
                      axisLine={false}
                      width={46}
                    />
                    <Tooltip
                      cursor={{ stroke: palette.crosshair, strokeWidth: 1, strokeDasharray: "3 3" }}
                      content={<VolatilityTooltip palette={palette} />}
                    />
                    <ReferenceLine yAxisId="ret" y={0} stroke={palette.axis} strokeDasharray="3 3" />
                    <Bar
                      yAxisId="ret"
                      dataKey="dailyPctChange"
                      name="Daily Change %"
                      isAnimationActive={!prefersReduced}
                      animationDuration={500}
                    >
                      {enriched.map((entry, idx) => (
                        <Cell
                          key={entry.date || idx}
                          fill={
                            typeof entry.dailyPctChange === "number" && entry.dailyPctChange >= 0
                              ? palette.positive
                              : palette.negative
                          }
                          fillOpacity={0.45}
                        />
                      ))}
                    </Bar>
                    <Area
                      yAxisId="ret"
                      type="monotone"
                      dataKey="cumulativeReturnPct"
                      name="Cumulative Return %"
                      stroke={palette.primary}
                      fill={`url(#cumRet-${safeId})`}
                      strokeWidth={2}
                      dot={false}
                      isAnimationActive={!prefersReduced}
                      animationDuration={600}
                    />
                    <Line
                      yAxisId="vol"
                      type="monotone"
                      dataKey="volatilityPct"
                      name="20d Ann. Volatility %"
                      stroke={palette.indigo}
                      strokeWidth={1.8}
                      strokeDasharray="5 3"
                      dot={false}
                      isAnimationActive={!prefersReduced}
                      animationDuration={600}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
