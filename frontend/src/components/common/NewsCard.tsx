import { ExternalLink } from "lucide-react";
import { useOptionalAppStore } from "../../store/AppStore";
import { formatDateShort, formatNumber } from "../../utils/format";
import { TiltCard } from "./MotionPrimitives";
import { SentimentBadge } from "./SentimentBadge";

/**
 * Editorial financial news card with 3D tilt elevation, source/date metadata,
 * ticker badge, sentiment indicator, and FinBERT net score footer.
 */
export function NewsCard({ article, ticker: tickerProp }) {
  const store = useOptionalAppStore();
  const displayTicker = tickerProp || article?.ticker || store?.ticker;

  return (
    <TiltCard
      as="article"
      className="flex flex-col justify-between rounded-xl p-4 transition-colors duration-150 hover:border-smart-border-luminous"
    >
      <div className="flex h-full flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-smart-text-muted">
              <span className="truncate font-semibold text-smart-text-secondary">
                {article.source || "Market News"}
              </span>
              <span aria-hidden="true">·</span>
              <span className="shrink-0 tabular-nums">
                {formatDateShort(article.publishedAt, true)}
              </span>
            </div>
            <SentimentBadge label={article.label} />
          </div>

          <h3 className="mt-2.5 text-sm font-semibold leading-snug text-smart-text-primary">
            <a
              href={article.url}
              target="_blank"
              rel="noreferrer"
              className="focus-ring-smart inline-flex items-start gap-1.5 rounded-sm transition-colors hover:text-smart-accent"
            >
              <span>{article.headline}</span>
              <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-55" />
            </a>
          </h3>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-smart-border-subtle pt-2.5 text-xs">
          <div className="flex items-center gap-2">
            {displayTicker && (
              <span className="rounded bg-smart-elevated px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-smart-text-secondary ring-1 ring-smart-border-subtle">
                {displayTicker}
              </span>
            )}
            <span className="text-smart-text-muted">FinBERT Net Score</span>
          </div>
          <span className="tabular-nums font-mono font-semibold text-smart-text-primary">
            {formatNumber(article.netScore, 3)}
          </span>
        </div>
      </div>
    </TiltCard>
  );
}
