/**
 * Skeleton loading state with status message for smooth perceived performance.
 */
export function Loader({ message = "Loading data..." }) {
  return (
    <div className="space-y-4 animate-fadeIn">
      <div className="smart-card-surface flex items-center gap-3 rounded-xl px-4 py-3 text-smart-text-secondary">
        <div className="h-4 w-4 animate-spin rounded-full border-2 border-smart-accent border-t-transparent" />
        <span className="text-sm font-medium">{message}</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((idx) => (
          <div key={idx} className="smart-card-surface h-24 animate-pulse rounded-xl p-4">
            <div className="h-3 w-20 rounded bg-smart-elevated" />
            <div className="mt-4 h-6 w-28 rounded bg-smart-elevated" />
          </div>
        ))}
      </div>
      <div className="smart-card-surface h-64 animate-pulse rounded-xl" />
    </div>
  );
}
