"""Unit tests for OHLCV cleaning."""

import numpy as np
import pandas as pd

from app.ml.preprocessing.cleaning import clean_ohlcv


def test_clean_ohlcv_deduplicates_sorts_and_drops_non_positive():
    raw = pd.DataFrame(
        {
            "Date": ["2025-01-03", "2025-01-02", "2025-01-02", "2025-01-04", "2025-01-05"],
            "Open": [101.0, 100.0, 100.5, 102.0, 103.0],
            "High": [102.0, 101.0, 101.5, 103.0, 104.0],
            "Low": [99.0, 98.0, 99.5, 101.0, 102.0],
            "Close": [101.5, 100.0, 100.8, 0.0, 103.5],
            "Adj Close": [101.5, 100.0, 100.8, 0.0, 103.5],
            "Volume": [1000, 900, 950, 500, -10],
        }
    )
    cleaned, report = clean_ohlcv(raw)
    assert report.duplicates_removed == 1
    assert report.invalid_rows_removed == 1
    assert report.final_rows == 3
    assert cleaned["date"].tolist() == ["2025-01-02", "2025-01-03", "2025-01-05"]
    assert cleaned["close"].iloc[0] == 100.8
    assert cleaned["volume"].iloc[-1] == 0.0


def test_clean_ohlcv_rejects_non_finite_values():
    raw = pd.DataFrame(
        {
            "Date": ["2025-01-02", "2025-01-03", "2025-01-04", "2025-01-05"],
            "Open": [100.0, np.inf, 102.0, 103.0],
            "High": [101.0, 102.0, -np.inf, 104.0],
            "Low": [99.0, 100.0, 101.0, 102.0],
            "Close": [100.5, np.inf, 102.5, 103.5],
            "Adj Close": [100.5, 101.0, -np.inf, 103.5],
            "Volume": [1000, 1000, 1000, np.inf],
        }
    )
    cleaned, report = clean_ohlcv(raw)
    assert report.invalid_rows_removed == 2
    assert report.final_rows == 2
    assert cleaned["date"].tolist() == ["2025-01-02", "2025-01-05"]
    for col in ["open", "high", "low", "close", "adj_close", "volume"]:
        assert np.all(np.isfinite(cleaned[col].to_numpy(dtype=np.float64)))
    assert cleaned["volume"].iloc[-1] == 0.0
