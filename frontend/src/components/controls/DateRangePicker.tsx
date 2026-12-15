import { useAppStore } from "../../store/AppStore";

/**
 * Historical start/end date range selector enforcing valid chronological bounds (startDate < endDate).
 */
export function DateRangePicker() {
  const { startDate, setStartDate, endDate, setEndDate } = useAppStore();

  const handleStartChange = (e) => {
    const nextStart = e.target.value;
    if (!nextStart || (endDate && nextStart >= endDate)) return;
    setStartDate(nextStart);
  };

  const handleEndChange = (e) => {
    const nextEnd = e.target.value;
    if (!nextEnd || (startDate && nextEnd <= startDate)) return;
    setEndDate(nextEnd);
  };

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <label className="flex items-center gap-1.5 text-smart-text-secondary">
        <span className="font-medium text-smart-text-muted">From</span>
        <input
          type="date"
          aria-label="Start date"
          value={startDate}
          max={endDate}
          onChange={handleStartChange}
          className="focus-ring-smart tabular-nums h-9 rounded-lg border border-smart-border-subtle bg-smart-elevated px-2.5 text-xs font-medium text-smart-text-primary transition-colors focus:border-smart-accent focus:bg-smart-surface focus:outline-none dark:[color-scheme:dark] min-w-48"
        />
      </label>
      <label className="flex items-center gap-1.5 text-smart-text-secondary">
        <span className="font-medium text-smart-text-muted">To</span>
        <input
          type="date"
          aria-label="End date"
          value={endDate}
          min={startDate}
          onChange={handleEndChange}
          className="focus-ring-smart tabular-nums h-9 rounded-lg border border-smart-border-subtle bg-smart-elevated px-2.5 text-xs font-medium text-smart-text-primary transition-colors focus:border-smart-accent focus:bg-smart-surface focus:outline-none dark:[color-scheme:dark] min-w-48"
        />
      </label>
    </div>
  );
}