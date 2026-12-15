import { useAppStore } from "../../store/AppStore";

/**
 * Forecast horizon selector (trading days ahead).
 */
export function HorizonSelector({ className = "" }) {
  const { horizon, setHorizon } = useAppStore();
  const horizons = [3, 7, 14, 30];
  const options =
    Number.isInteger(horizon) && horizon >= 1 && horizon <= 60
      ? [...new Set([...horizons, horizon])].sort((a, b) => a - b)
      : horizons;

  return (
    <label className={`flex items-center gap-2 text-xs text-smart-text-secondary ${className}`}>
      <span className="font-medium text-smart-text-muted">Horizon</span>
      <select
        aria-label="Forecast horizon"
        value={horizon}
        onChange={(e) => setHorizon(Number(e.target.value))}
        className="focus-ring-smart tabular-nums h-9 rounded-lg border border-smart-border-subtle bg-smart-elevated px-2.5 text-xs font-semibold text-smart-text-primary transition-colors focus:border-smart-accent focus:bg-smart-surface focus:outline-none dark:[color-scheme:dark] min-w-48"
      >
        {options.map((h) => (
          <option key={h} value={h}>
            {h} trading days
          </option>
        ))}
      </select>
    </label>
  );
}