"""OHLCV data cleaning: deduplication, sorting, and missing/invalid value handling."""

from dataclasses import dataclass

import numpy as np
import pandas as pd

REQUIRED_PRICE_COLUMNS = ["date", "open", "high", "low", "close", "adj_close", "volume"]


@dataclass
class CleaningReport:
    """Summary of cleaning actions applied to an OHLCV DataFrame."""

    initial_rows: int
    final_rows: int
    duplicates_removed: int
    invalid_rows_removed: int
    missing_values_filled: int


def clean_ohlcv(df: pd.DataFrame) -> tuple[pd.DataFrame, CleaningReport]:
    """Clean historical OHLCV data.

    Steps:
    1. Normalize column names to snake_case and ensure required columns exist.
    2. Parse and sort by date ascending; drop duplicate dates (keep last).
    3. Remove rows with missing or non-positive close/adj_close prices.
    4. Forward-fill minor missing OHLC/volume values (never inventing close prices).
    """
    if df is None or df.empty:
        empty = pd.DataFrame(columns=REQUIRED_PRICE_COLUMNS)
        return empty, CleaningReport(0, 0, 0, 0, 0)

    working = df.copy()
    working.columns = [str(c).strip().lower().replace(" ", "_") for c in working.columns]

    if "adj_close" not in working.columns and "close" in working.columns:
        working["adj_close"] = working["close"]

    for col in REQUIRED_PRICE_COLUMNS:
        if col not in working.columns:
            working[col] = np.nan

    working = working[REQUIRED_PRICE_COLUMNS].copy()
    initial_rows = len(working)

    working["date"] = pd.to_datetime(working["date"], errors="coerce").dt.strftime("%Y-%m-%d")
    invalid_dates = int(working["date"].isna().sum())
    working = working.dropna(subset=["date"])

    before_dedup = len(working)
    working = working.sort_values("date").drop_duplicates(subset=["date"], keep="last")
    duplicates_removed = before_dedup - len(working)

    numeric_cols = ["open", "high", "low", "close", "adj_close", "volume"]
    for col in numeric_cols:
        working[col] = pd.to_numeric(working[col], errors="coerce")
        working[col] = working[col].where(np.isfinite(working[col]), np.nan)

    # Rows with missing, non-finite, or non-positive close / adj_close cannot be used
    valid_close_mask = (
        np.isfinite(working["close"])
        & np.isfinite(working["adj_close"])
        & (working["close"] > 0)
        & (working["adj_close"] > 0)
    )
    invalid_price_rows = int((~valid_close_mask).sum())
    working = working[valid_close_mask].copy()

    # Negative volume is invalid -> set to 0
    working.loc[working["volume"] < 0, "volume"] = 0

    missing_before_fill = int(working[["open", "high", "low", "volume"]].isna().sum().sum())
    working[["open", "high", "low"]] = working[["open", "high", "low"]].ffill().bfill()
    for col in ["open", "high", "low"]:
        working[col] = working[col].fillna(working["close"])
    working["volume"] = working["volume"].fillna(0.0)
    missing_values_filled = missing_before_fill

    working = working.reset_index(drop=True)
    report = CleaningReport(
        initial_rows=initial_rows,
        final_rows=len(working),
        duplicates_removed=duplicates_removed,
        invalid_rows_removed=invalid_dates + invalid_price_rows,
        missing_values_filled=missing_values_filled,
    )
    return working, report
