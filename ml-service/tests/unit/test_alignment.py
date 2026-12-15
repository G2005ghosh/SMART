"""Unit tests for sentiment trading-date mapping and 1-day lag."""

import pandas as pd

from app.ml.sentiment.alignment import align_and_lag_sentiment


def test_post_close_article_shifts_to_next_trading_day_and_lags():
    trading_dates = ["2025-01-06", "2025-01-07", "2025-01-08"]
    # 2025-01-06 22:00 UTC is 17:00 EST (after 16:00 close)
    # -> effective 2025-01-07 -> lagged to 2025-01-08
    articles = [
        {
            "published_at": "2025-01-06T22:00:00Z",
            "label": "positive",
            "positive": 0.9,
            "negative": 0.05,
            "net_score": 0.85,
        }
    ]
    aligned = align_and_lag_sentiment(articles, trading_dates, ticker="AAPL")
    row_jan7 = aligned.loc[aligned["date"] == "2025-01-07"].iloc[0]
    row_jan8 = aligned.loc[aligned["date"] == "2025-01-08"].iloc[0]

    assert abs(row_jan7["sentiment_raw"] - 0.85) < 1e-6
    assert pd.isna(row_jan7["sentiment_lag_1"])
    assert abs(row_jan8["sentiment_lag_1"] - 0.85) < 1e-6
