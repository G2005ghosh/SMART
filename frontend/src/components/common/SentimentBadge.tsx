const BADGE_STYLES = {
  positive:
    "bg-emerald-500/12 text-smart-positive ring-1 ring-emerald-500/25",
  negative:
    "bg-rose-500/12 text-smart-negative ring-1 ring-rose-500/25",
  neutral:
    "bg-smart-elevated text-smart-text-secondary ring-1 ring-smart-border-subtle",
};

/**
 * Consistent Positive / Negative / Neutral sentiment pill badge.
 */
export function SentimentBadge({ label }) {
  if (!label) return <span className="text-xs text-smart-text-muted">—</span>;
  const key = label.toLowerCase();
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
        BADGE_STYLES[key] || BADGE_STYLES.neutral
      }`}
    >
      {label}
    </span>
  );
}
