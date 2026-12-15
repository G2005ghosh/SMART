"""Shared pytest fixtures (test-only synthetic series, never used in the app)."""

from datetime import date, timedelta

import numpy as np
import pandas as pd
import pytest


@pytest.fixture
def sample_price_df() -> pd.DataFrame:
    """Generate a deterministic 120-trading-day synthetic OHLCV DataFrame for tests."""
    rng = np.random.default_rng(42)
    dates: list[str] = []
    cursor = date(2025, 1, 2)
    while len(dates) < 120:
        if cursor.weekday() < 5:
            dates.append(cursor.isoformat())
        cursor += timedelta(days=1)

    returns = rng.normal(loc=0.0005, scale=0.015, size=len(dates))
    close = 100.0 * np.exp(np.cumsum(returns))
    open_p = close * (1.0 + rng.normal(0.0, 0.003, size=len(dates)))
    high = np.maximum(open_p, close) * (1.0 + rng.uniform(0.001, 0.01, size=len(dates)))
    low = np.minimum(open_p, close) * (1.0 - rng.uniform(0.001, 0.01, size=len(dates)))
    volume = rng.integers(100_000, 1_000_000, size=len(dates)).astype(float)

    return pd.DataFrame(
        {
            "date": dates,
            "open": open_p,
            "high": high,
            "low": low,
            "close": close,
            "adj_close": close,
            "volume": volume,
        }
    )
