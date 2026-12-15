"""Align daily sentiment to trading dates and apply a strict one-trading-day lag."""

from datetime import date

import pandas as pd

from app.ml.sentiment.aggregation import aggregate_daily_sentiment
from app.utils.dates import map_publication_to_trading_date, parse_iso_date


def align_and_lag_sentiment(
    articles: list[dict],
    trading_dates: list[str],
    ticker: str,
) -> pd.DataFrame:
    """Map articles to trading dates, aggregate daily, and lag by 1 trading day.

    Day t receives `sentiment_lag_1` equal to the aggregated sentiment from trading day t-1.
    Days without prior-day news keep NaN (never filled with fabricated scores).
    """
    parsed_trading_dates: list[date] = sorted({parse_iso_date(d) for d in trading_dates})
    date_strings = [d.isoformat() for d in parsed_trading_dates]
    base = pd.DataFrame({"date": date_strings})

    if not articles or not date_strings:
        base["sentiment_raw"] = float("nan")
        base["sentiment_lag_1"] = float("nan")
        base["article_count"] = 0
        return base

    mapped: list[dict] = []
    for art in articles:
        eff_date = map_publication_to_trading_date(
            art["published_at"],
            ticker=ticker,
            trading_dates=parsed_trading_dates,
        )
        net_score = art.get("net_score")
        if net_score is None:
            net_score = float(art.get("positive", 0.0)) - float(art.get("negative", 0.0))
        mapped.append(
            {
                "trading_date": eff_date.isoformat(),
                "net_score": float(net_score),
                "label": str(art.get("label", "neutral")).lower(),
            }
        )

    daily = aggregate_daily_sentiment(mapped)
    merged = base.merge(
        daily[["date", "mean_score", "article_count"]],
        on="date",
        how="left",
    ).rename(columns={"mean_score": "sentiment_raw"})

    merged["article_count"] = merged["article_count"].fillna(0).astype(int)
    # Strict 1-trading-day lag to prevent lookahead leakage
    merged["sentiment_lag_1"] = merged["sentiment_raw"].shift(1)
    return merged
