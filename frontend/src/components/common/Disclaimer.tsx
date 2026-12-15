import { ShieldAlert } from "lucide-react";

/**
 * Persistent "not investment advice" research notice.
 */
export function Disclaimer() {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-2 text-xs text-amber-900 dark:border-amber-400/20 dark:bg-amber-500/10 dark:text-amber-200">
      <ShieldAlert className="h-4 w-4 shrink-0 text-smart-warning" />
      <span>
        <strong className="font-semibold">Research &amp; Educational Use Only:</strong> Forecasts are
        statistical estimates from historical prices and news sentiment, not investment advice.
      </span>
    </div>
  );
}
