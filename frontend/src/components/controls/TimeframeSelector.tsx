import { useAppStore } from "../../store/AppStore";

const TIMEFRAMES = [
  { id: "1M", label: "1M", months: 1 },
  { id: "3M", label: "3M", months: 3 },
  { id: "6M", label: "6M", months: 6 },
  { id: "1Y", label: "1Y", months: 12 },
  { id: "ALL", label: "ALL", months: 60 },
];

function computeStartDate(endStr, months) {
  const base = endStr ? new Date(`${endStr}T00:00:00Z`) : new Date();
  const d = Number.isNaN(base.getTime()) ? new Date() : base;
  d.setUTCMonth(d.getUTCMonth() - months);
  return d.toISOString().slice(0, 10);
}

/**
 * Compact quick-timeframe selector bar (1M, 3M, 6M, 1Y, ALL) updating startDate/endDate in appStore.
 */
export function TimeframeSelector() {
  const { startDate, endDate, setStartDate, setEndDate, setDateRange } = useAppStore();

  const handleSelect = (months) => {
    const today = new Date().toISOString().slice(0, 10);
    const nextStart = computeStartDate(today, months);
    if (typeof setDateRange === "function") {
      setDateRange(nextStart, today);
    } else {
      setEndDate(today);
      setStartDate(nextStart);
    }
  };

  return (
    <div
      role="group"
      aria-label="Quick timeframe"
      className="inline-flex rounded-lg border border-smart-border-subtle bg-smart-elevated p-0.5"
    >
      {TIMEFRAMES.map((tf) => {
        const expectedStart = computeStartDate(endDate, tf.months);
        const active = startDate === expectedStart;
        return (
          <button
            key={tf.id}
            type="button"
            onClick={() => handleSelect(tf.months)}
            aria-pressed={active}
            className={`focus-ring-smart tabular-nums rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
              active
                ? "bg-smart-accent text-white shadow-xs dark:text-slate-950"
                : "text-smart-text-secondary hover:text-smart-text-primary"
            }`}
          >
            {tf.label}
          </button>
        );
      })}
    </div>
  );
}
