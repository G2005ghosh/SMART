import { BarChart2 } from "lucide-react";

/**
 * Empty state placeholder when no backend data is available yet.
 */
export function EmptyState({ title = "No data available", description = undefined, action = undefined }) {
  return (
    <div className="smart-card-surface flex flex-col items-center justify-center rounded-xl border-dashed px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-smart-elevated text-smart-text-muted ring-1 ring-smart-border-subtle">
        <BarChart2 className="h-5 w-5" />
      </div>
      <p className="mt-3 text-sm font-semibold text-smart-text-primary">{title}</p>
      {description && (
        <p className="mt-1 max-w-md text-xs text-smart-text-secondary">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
