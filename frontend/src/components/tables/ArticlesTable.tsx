import { ExternalLink } from "lucide-react";
import { formatDate, formatSignedNumber } from "../../utils/format";
import { SentimentBadge } from "../common/SentimentBadge";

/**
 * Table of fetched news articles with FinBERT classification labels and signed net scores.
 */
export function ArticlesTable({ articles }) {
  if (!articles?.length) return null;

  return (
    <div className="smart-card-surface overflow-x-auto rounded-xl">
      <table className="min-w-full divide-y divide-[var(--smart-border-subtle)] text-sm">
        <thead className="sticky top-0 z-10 bg-[var(--smart-bg-elevated)] text-left text-xs font-semibold uppercase tracking-wider text-[var(--smart-text-muted)]">
          <tr>
            <th scope="col" className="px-4 py-3">
              Date
            </th>
            <th scope="col" className="px-4 py-3">
              Headline
            </th>
            <th scope="col" className="px-4 py-3">
              Source
            </th>
            <th scope="col" className="px-4 py-3">
              Sentiment
            </th>
            <th scope="col" className="px-4 py-3 text-right">
              Net Score
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--smart-border-subtle)]">
          {articles.map((art, idx) => {
            const score = typeof art.netScore === "number" ? art.netScore : null;
            const scoreColorClass =
              score === null
                ? "text-[var(--smart-text-muted)]"
                : score > 0.05
                  ? "text-[var(--smart-positive)]"
                  : score < -0.05
                    ? "text-[var(--smart-negative)]"
                    : "text-[var(--smart-text-secondary)]";

            return (
              <tr
                key={art.id || art.url || idx}
                className="transition-colors hover:bg-[var(--smart-bg-hover)]"
              >
                <td className="tabular-nums whitespace-nowrap px-4 py-3 font-mono text-xs text-[var(--smart-text-muted)]">
                  {formatDate(art.publishedAt)}
                </td>
                <td className="px-4 py-3 text-[var(--smart-text-primary)]">
                  {art.url ? (
                    <a
                      href={art.url}
                      target="_blank"
                      rel="noreferrer"
                      className="focus-ring-smart inline-flex items-center gap-1.5 rounded font-medium hover:text-[var(--smart-accent-primary)] hover:underline"
                    >
                      <span>{art.headline}</span>
                      <ExternalLink className="h-3 w-3 shrink-0 opacity-50" />
                    </a>
                  ) : (
                    <span className="font-medium">{art.headline}</span>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <span className="inline-flex items-center rounded-md border border-[var(--smart-border-subtle)] bg-[var(--smart-bg-elevated)] px-2 py-0.5 text-xs font-medium text-[var(--smart-text-secondary)]">
                    {art.source || "—"}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <SentimentBadge label={art.label} />
                </td>
                <td
                  className={`tabular-nums whitespace-nowrap px-4 py-3 text-right font-mono text-xs font-semibold ${scoreColorClass}`}
                >
                  {formatSignedNumber(art.netScore, 3)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
