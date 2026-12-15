"""Daily sentiment aggregation; no-news days remain gaps."""

from dataclasses import dataclass

import pandas as pd


@dataclass
class DailySentimentRecord:
    """Aggregated sentiment for a single trading date."""

    date: str
    mean_score: float
    article_count: int
    positive_count: int
    negative_count: int
    neutral_count: int


def aggregate_daily_sentiment(
    scored_articles: list[dict],
) -> pd.DataFrame:
    """Aggregate scored articles by effective trading date.

    Returns a DataFrame with columns:
    [date, mean_score, article_count, positive_count, negative_count, neutral_count].
    Days without articles are not fabricated.
    """
    columns = [
        "date",
        "mean_score",
        "article_count",
        "positive_count",
        "negative_count",
        "neutral_count",
    ]
    if not scored_articles:
        return pd.DataFrame(columns=columns)

    df = pd.DataFrame(scored_articles)
    if df.empty or "trading_date" not in df.columns:
        return pd.DataFrame(columns=columns)

    grouped = (
        df.groupby("trading_date", as_index=False)
        .agg(
            mean_score=("net_score", "mean"),
            article_count=("net_score", "count"),
            positive_count=("label", lambda s: int((s == "positive").sum())),
            negative_count=("label", lambda s: int((s == "negative").sum())),
            neutral_count=("label", lambda s: int((s == "neutral").sum())),
        )
        .rename(columns={"trading_date": "date"})
        .sort_values("date")
        .reset_index(drop=True)
    )
    return grouped
