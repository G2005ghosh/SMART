import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { TiltCard } from "./MotionPrimitives";
import { Sparkline } from "./Sparkline";

const ACCENT_MAP = {
  blue: {
    topBar: "from-blue-500/80 via-cyan-400/60 to-transparent",
    dot: "bg-blue-500 dark:bg-cyan-400",
    glow: "radial-gradient(180px circle at 95% 5%, rgba(56, 189, 248, 0.14), transparent 70%)",
    spark: "#38bdf8",
    iconBg: "bg-blue-500/10 text-blue-600 dark:bg-cyan-500/15 dark:text-cyan-300",
  },
  emerald: {
    topBar: "from-emerald-500/85 via-teal-400/60 to-transparent",
    dot: "bg-emerald-500 dark:bg-emerald-400",
    glow: "radial-gradient(180px circle at 95% 5%, rgba(16, 185, 129, 0.15), transparent 70%)",
    spark: "#10b981",
    iconBg: "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300",
  },
  rose: {
    topBar: "from-rose-500/85 via-pink-400/60 to-transparent",
    dot: "bg-rose-500 dark:bg-rose-400",
    glow: "radial-gradient(180px circle at 95% 5%, rgba(244, 63, 94, 0.14), transparent 70%)",
    spark: "#fb7185",
    iconBg: "bg-rose-500/10 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300",
  },
  amber: {
    topBar: "from-amber-500/85 via-orange-400/60 to-transparent",
    dot: "bg-amber-500 dark:bg-amber-400",
    glow: "radial-gradient(180px circle at 95% 5%, rgba(245, 158, 11, 0.14), transparent 70%)",
    spark: "#fbbf24",
    iconBg: "bg-amber-500/10 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300",
  },
  indigo: {
    topBar: "from-indigo-500/85 via-violet-400/60 to-transparent",
    dot: "bg-indigo-500 dark:bg-indigo-400",
    glow: "radial-gradient(180px circle at 95% 5%, rgba(129, 140, 248, 0.14), transparent 70%)",
    spark: "#818cf8",
    iconBg: "bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300",
  },
};

/**
 * Commercial-grade 3D KPI card with hairline surface, corner radial tint,
 * micro-dot tracked label, tabular readout, directional delta pill, and inline sparkline.
 */
interface MetricCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  delta?: string | number;
  deltaPositive?: boolean;
  icon: any;
  accent?: keyof typeof ACCENT_MAP;
  sparklineData?: any[];
  badge?: string;
  footer?: React.ReactNode;
  onClick?: () => void;
  actionLabel?: string;
}

export function MetricCard({
  label,
  value,
  subtext,
  delta,
  deltaPositive,
  icon: Icon,
  accent,
  sparklineData,
  badge,
  footer,
  onClick,
  actionLabel,
}: MetricCardProps) {
  const resolvedKey =
    accent && ACCENT_MAP[accent]
      ? accent
      : deltaPositive === false
      ? "rose"
      : deltaPositive === true
      ? "emerald"
      : "blue";
  const theme = ACCENT_MAP[resolvedKey];
  const hasSparkline = Array.isArray(sparklineData) && sparklineData.length >= 2;
  const interactive = typeof onClick === "function";

  const handleKeyDown = (e) => {
    if (!interactive) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <TiltCard
      onClick={interactive ? onClick : undefined}
      onKeyDown={interactive ? handleKeyDown : undefined}
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive && actionLabel ? `${label} — ${actionLabel}` : undefined}
      className={`rounded-xl p-4 transition-all duration-150 hover:border-smart-border-luminous ${
        interactive ? "focus-ring-smart cursor-pointer active:scale-[0.99]" : ""
      }`}
    >
      {/* Subtle corner radial tint */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-xl"
        style={{ backgroundImage: theme.glow }}
      />
      {/* Semantic top-edge accent rule */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${theme.topBar}`}
      />

      <div className="relative flex h-full flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-smart-text-muted">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${theme.dot}`} />
              <span className="truncate">{label}</span>
            </span>
            <div className="flex items-center gap-1.5">
              {badge}
              {Icon && (
                <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${theme.iconBg}`}>
                  <Icon className="h-3.5 w-3.5" />
                </span>
              )}
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-baseline gap-2">
            <span className="tabular-nums text-2xl font-bold tracking-tight text-smart-text-primary">
              {value}
            </span>
            {delta !== undefined && delta !== null && (
              <span
                className={`tabular-nums inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-semibold ${
                  deltaPositive
                    ? "bg-emerald-500/12 text-smart-positive"
                    : "bg-rose-500/12 text-smart-negative"
                }`}
              >
                {deltaPositive ? (
                  <ArrowUpRight className="h-3 w-3 shrink-0" />
                ) : (
                  <ArrowDownRight className="h-3 w-3 shrink-0" />
                )}
                <span>{delta}</span>
              </span>
            )}
          </div>
        </div>

        {(hasSparkline || subtext || footer || actionLabel) && (
          <div className="mt-3 space-y-2">
            <div className="flex items-end justify-between gap-3">
              {subtext ? (
                <p className="min-w-0 flex-1 truncate text-xs text-smart-text-secondary">{subtext}</p>
              ) : (
                <span />
              )}
              {hasSparkline && (
                <div className="w-24 shrink-0">
                  <Sparkline data={sparklineData} color={theme.spark} height={24} />
                </div>
              )}
            </div>
            {(footer || actionLabel) && (
              <div className="flex items-center justify-between gap-2 border-t border-smart-border-subtle pt-2 text-[11px] text-smart-text-muted">
                <span className="truncate">{footer}</span>
                {actionLabel && (
                  <span className="shrink-0 font-semibold text-smart-accent">{actionLabel} →</span>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </TiltCard>
  );
}
