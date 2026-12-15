"""Service for FinBERT article classification and lagged daily alignment."""

import pandas as pd

from app.core.config import get_settings
from app.ml.sentiment.alignment import align_and_lag_sentiment
from app.ml.sentiment.finbert_classifier import FinBertClassifier


class SentimentService:
    """Runs FinBERT over news articles and aligns daily scores."""

    def __init__(self, classifier: FinBertClassifier | None = None) -> None:
        settings = get_settings()
        self.classifier = classifier or FinBertClassifier(model_name=settings.sentiment_model)

    def analyze_articles(
        self,
        ticker: str,
        articles: list[dict],
        trading_dates: list[str] | None = None,
    ) -> dict:
        """Classify each article with FinBERT and optionally align to trading_dates."""
        texts = [
            f"{a.get('headline', '')}. {a.get('description', '')}".strip(". ") for a in articles
        ]
        preds = self.classifier.classify_batch(texts)

        scored_articles: list[dict] = []
        counts = {"positive": 0, "negative": 0, "neutral": 0}
        for art, pred in zip(articles, preds, strict=True):
            counts[pred.label] = counts.get(pred.label, 0) + 1
            scored_articles.append(
                {
                    "id": art.get("id"),
                    "published_at": art["published_at"],
                    "headline": art.get("headline", ""),
                    "label": pred.label,
                    "positive": pred.positive,
                    "negative": pred.negative,
                    "neutral": pred.neutral,
                    "net_score": pred.net_score,
                }
            )

        daily_series: list[dict] = []
        if trading_dates:
            aligned_df = align_and_lag_sentiment(scored_articles, trading_dates, ticker=ticker)
            for row in aligned_df.to_dict(orient="records"):
                daily_series.append(
                    {
                        "date": str(row["date"]),
                        "sentiment_raw": (
                            None if pd.isna(row["sentiment_raw"]) else float(row["sentiment_raw"])
                        ),
                        "sentiment_lag_1": (
                            None
                            if pd.isna(row["sentiment_lag_1"])
                            else float(row["sentiment_lag_1"])
                        ),
                        "article_count": int(row["article_count"]),
                    }
                )

        return {
            "ticker": ticker.upper(),
            "total_articles": len(scored_articles),
            "distribution": counts,
            "articles": scored_articles,
            "daily": daily_series,
        }
