import { Activity, MinusCircle, Search, ThumbsDown, ThumbsUp } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { fetchTickerSentiment } from "../../api/sentiment";
import { SentimentChart } from "../../components/charts/SentimentChart";
import { SentimentDonutChart } from "../../components/charts/SentimentDonutChart";
import { EmptyState } from "../../components/common/EmptyState";
import { ErrorBanner } from "../../components/common/ErrorBanner";
import { Loader } from "../../components/common/Loader";
import { MetricCard } from "../../components/common/MetricCard";
import { StaggerGroup, StaggerItem } from "../../components/common/MotionPrimitives";
import { NewsCard } from "../../components/common/NewsCard";
import { ArticlesTable } from "../../components/tables/ArticlesTable";
import { useAppStore } from "../../store/appStore";
import { formatPercent } from "../../utils/format";

/**
 * News Sentiment workspace: FinBERT distribution, daily trend, persistent filters, and editorial cards/table view.
 */
export function NewsSentimentPage() {
  const { ticker, sentimentFilters, setSentimentFilters, refreshKey } = useAppStore();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const labelFilter = sentimentFilters?.label || "all";
  const searchQuery = sentimentFilters?.query || "";
  const viewMode = sentimentFilters?.viewMode || "cards";

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchTickerSentiment(ticker)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [ticker, refreshKey]);

  const filteredArticles = useMemo(() => {
    if (!data?.articles) return [];
    const q = searchQuery.trim().toLowerCase();
    return data.articles.filter((art) => {
      if (labelFilter !== "all" && art.label !== labelFilter) return false;
      if (q && !art.headline?.toLowerCase().includes(q) && !art.source?.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [data, labelFilter, searchQuery]);

  if (loading) return <Loader message={`Loading news sentiment for ${ticker}...`} />;
  if (error) return <ErrorBanner message={error} />;
  if (!data || data.totalArticles === 0) {
    return (
      <EmptyState
        title={`No news articles available for ${ticker}`}
        description={data?.notice || "Configure FINNHUB_API_KEY or NEWSAPI_KEY to fetch news."}
      />
    );
  }

  const pos = data.distribution?.positive || 0;
  const neu = data.distribution?.neutral || 0;
  const neg = data.distribution?.negative || 0;
  const distTotal = pos + neu + neg || 1;
  const posPct = ((pos / distTotal) * 100).toFixed(1);
  const neuPct = ((neu / distTotal) * 100).toFixed(1);
  const negPct = ((neg / distTotal) * 100).toFixed(1);
  const netRatioPct = ((pos - neg) / distTotal) * 100;

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-smart-text-primary">
            {ticker} News Sentiment
          </h1>
          <p className="mt-0.5 text-xs text-smart-text-muted">
            FinBERT classification · Coverage: {data.coverageWindow?.start || "—"} →{" "}
            {data.coverageWindow?.end || "—"} ({data.coverageWindow?.daysWithSentiment || 0} days)
          </p>
        </div>
      </div>

      {/* 3D KPI Cards */}
      <StaggerGroup className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StaggerItem>
          <MetricCard
            label="Positive"
            value={pos}
            accent="emerald"
            subtext={`${posPct}% of scored coverage`}
            icon={ThumbsUp}
          />
        </StaggerItem>
        <StaggerItem>
          <MetricCard
            label="Neutral"
            value={neu}
            accent="blue"
            subtext={`${neuPct}% of scored coverage`}
            icon={MinusCircle}
          />
        </StaggerItem>
        <StaggerItem>
          <MetricCard
            label="Negative"
            value={neg}
            accent="rose"
            subtext={`${negPct}% of scored coverage`}
            icon={ThumbsDown}
          />
        </StaggerItem>
        <StaggerItem>
          <MetricCard
            label="Net Sentiment Ratio"
            value={formatPercent(netRatioPct, 1)}
            deltaPositive={netRatioPct >= 0}
            accent={netRatioPct >= 0 ? "emerald" : "rose"}
            subtext={`${data.totalArticles} total articles`}
            icon={Activity}
          />
        </StaggerItem>
      </StaggerGroup>

      {/* Proportional Sentiment Distribution Bar */}
      <div className="smart-card-surface rounded-xl p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-smart-text-primary">Sentiment Distribution</span>
          <div className="flex items-center gap-3 text-[11px] font-medium text-smart-text-muted">
            <span className="text-smart-positive">Pos {posPct}%</span>
            <span>Neu {neuPct}%</span>
            <span className="text-smart-negative">Neg {negPct}%</span>
          </div>
        </div>
        <div
          className="flex h-2.5 w-full overflow-hidden rounded-full bg-smart-elevated"
          role="img"
          aria-label={`Sentiment distribution: ${posPct}% positive, ${neuPct}% neutral, ${negPct}% negative`}
        >
          {pos > 0 && (
            <div
              style={{ width: `${posPct}%` }}
              className="h-full bg-emerald-500 transition-all duration-300"
            />
          )}
          {neu > 0 && (
            <div
              style={{ width: `${neuPct}%` }}
              className="h-full bg-slate-400 transition-all duration-300 dark:bg-slate-600"
            />
          )}
          {neg > 0 && (
            <div
              style={{ width: `${negPct}%` }}
              className="h-full bg-rose-500 transition-all duration-300"
            />
          )}
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="smart-card-surface rounded-xl p-5">
          <h2 className="mb-2 text-sm font-semibold text-smart-text-primary">
            Sentiment Breakdown
          </h2>
          <SentimentDonutChart counts={data.distribution} />
        </div>
        {data.daily?.length > 0 && (
          <div className="smart-card-surface rounded-xl p-5 lg:col-span-2">
            <h2 className="mb-3 text-sm font-semibold text-smart-text-primary">
              Daily Net Sentiment Trend
            </h2>
            <SentimentChart daily={data.daily} />
          </div>
        )}
      </div>

      {/* Persistent Filter & Search Bar */}
      <div className="smart-card-surface flex flex-wrap items-center justify-between gap-3 rounded-xl p-3.5">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Sentiment filter">
          {["all", "positive", "neutral", "negative"].map((lbl) => {
            const active = labelFilter === lbl;
            return (
              <button
                key={lbl}
                type="button"
                onClick={() => setSentimentFilters({ label: lbl })}
                aria-pressed={active}
                className={`focus-ring-smart rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                  active
                    ? "bg-smart-accent text-white shadow-xs dark:text-slate-950"
                    : "bg-smart-elevated text-smart-text-secondary hover:bg-smart-hover hover:text-smart-text-primary"
                }`}
              >
                {lbl}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-smart-text-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSentimentFilters({ query: e.target.value })}
              placeholder="Filter headlines..."
              aria-label="Filter news headlines"
              className="focus-ring-smart h-8 rounded-lg border border-smart-border-subtle bg-smart-elevated pl-8 pr-3 text-xs text-smart-text-primary placeholder:text-smart-text-muted focus:border-smart-accent focus:bg-smart-surface focus:outline-none"
            />
          </div>
          <div
            role="group"
            aria-label="News view mode"
            className="inline-flex rounded-lg border border-smart-border-subtle bg-smart-elevated p-0.5"
          >
            {["cards", "table"].map((mode) => {
              const active = viewMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setSentimentFilters({ viewMode: mode })}
                  aria-pressed={active}
                  className={`focus-ring-smart rounded-md px-2.5 py-1 text-xs font-semibold capitalize transition ${
                    active
                      ? "bg-smart-surface text-smart-text-primary shadow-xs"
                      : "text-smart-text-muted hover:text-smart-text-primary"
                  }`}
                >
                  {mode}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {filteredArticles.length === 0 ? (
        <EmptyState title="No articles match your filter" />
      ) : viewMode === "cards" ? (
        <StaggerGroup className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredArticles.map((art, idx) => (
            <StaggerItem key={art.id || art.url || idx}>
              <NewsCard article={art} ticker={ticker} />
            </StaggerItem>
          ))}
        </StaggerGroup>
      ) : (
        <ArticlesTable articles={filteredArticles} />
      )}
    </section>
  );
}
