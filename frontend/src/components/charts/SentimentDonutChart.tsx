import { useReducedMotion } from "framer-motion";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { useOptionalAppStore } from "../../store/AppStore";
import { getChartTheme } from "../../utils/modelColors";

/**
 * Asset-allocation style segmented donut chart showing Positive / Neutral / Negative sentiment counts,
 * bold center total readout, and aligned breakdown legend with counts & percentages.
 */
export function SentimentDonutChart({ counts, positive, neutral, negative }) {
  const store = useOptionalAppStore();
  const isDark = store?.isDark ?? false;
  const prefersReduced = useReducedMotion();

  const pos = Number(counts?.positive ?? positive ?? 0);
  const neu = Number(counts?.neutral ?? neutral ?? 0);
  const neg = Number(counts?.negative ?? negative ?? 0);
  const total = pos + neu + neg;

  if (!total) return null;

  const palette = getChartTheme(isDark);
  const allSlices = [
    {
      name: "Positive",
      value: pos,
      pct: ((pos / total) * 100).toFixed(1),
      color: palette.positive,
    },
    {
      name: "Neutral",
      value: neu,
      pct: ((neu / total) * 100).toFixed(1),
      color: isDark ? "#64748b" : "#94a3b8",
    },
    {
      name: "Negative",
      value: neg,
      pct: ((neg / total) * 100).toFixed(1),
      color: palette.negative,
    },
  ];

  const activeSlices = allSlices.filter((s) => s.value > 0);

  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="h-52 w-full sm:h-56 sm:w-52 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={activeSlices}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius="60%"
              outerRadius="86%"
              paddingAngle={activeSlices.length > 1 ? 3 : 0}
              cornerRadius={4}
              stroke="none"
              isAnimationActive={!prefersReduced}
              animationDuration={650}
            >
              {activeSlices.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <text
              x="50%"
              y="46%"
              textAnchor="middle"
              dominantBaseline="central"
              fill={palette.tooltipText}
              style={{ fontSize: "22px", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}
            >
              {total}
            </text>
            <text
              x="50%"
              y="58%"
              textAnchor="middle"
              dominantBaseline="central"
              fill={palette.axis}
              style={{ fontSize: "10px", fontWeight: 600, letterSpacing: "0.08em" }}
            >
              ARTICLES
            </text>
            <Tooltip
              formatter={(value, name) => {
                const pct = total > 0 ? ((Number(value) / total) * 100).toFixed(1) : "0.0";
                return [`${value} (${pct}%)`, name];
              }}
              contentStyle={{
                backgroundColor: palette.tooltipBg,
                borderColor: palette.tooltipBorder,
                color: palette.tooltipText,
                borderRadius: "0.75rem",
                fontSize: "12px",
                boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.12)",
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <ul className="w-full space-y-2.5 text-xs" aria-label="Sentiment breakdown percentages">
        {allSlices.map((item) => (
          <li
            key={item.name}
            className="flex items-center justify-between gap-3 rounded-lg border border-[var(--smart-border-subtle)] bg-[var(--smart-bg-elevated)] px-3 py-2"
          >
            <span className="inline-flex items-center gap-2 font-medium text-[var(--smart-text-primary)]">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span>{item.name}</span>
            </span>
            <span className="tabular-nums font-semibold text-[var(--smart-text-primary)]">
              {item.value}{" "}
              <span className="font-normal text-[var(--smart-text-muted)]">({item.pct}%)</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
