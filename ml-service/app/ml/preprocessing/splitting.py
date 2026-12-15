"""Chronological train / validation / test splitting with zero shuffling."""

from dataclasses import dataclass

import pandas as pd

from app.core.exceptions import InsufficientHistoryError


@dataclass
class ChronologicalSplit:
    """Container for chronological data splits."""

    train: pd.DataFrame
    val: pd.DataFrame
    test: pd.DataFrame


def chronological_split(
    df: pd.DataFrame,
    train_ratio: float = 0.70,
    val_ratio: float = 0.15,
    test_ratio: float = 0.15,
    min_rows: int = 30,
) -> ChronologicalSplit:
    """Split a date-sorted DataFrame chronologically without shuffling.

    Raises InsufficientHistoryError if the dataset is too small or ratios do not sum to ~1.
    """
    if abs((train_ratio + val_ratio + test_ratio) - 1.0) > 1e-6:
        raise ValueError("train_ratio + val_ratio + test_ratio must equal 1.0")

    if df is None or len(df) < min_rows:
        got = 0 if df is None else len(df)
        raise InsufficientHistoryError(
            f"At least {min_rows} rows required for chronological split, got {got}."
        )

    ordered = df.sort_values("date").reset_index(drop=True)
    n = len(ordered)
    train_end = int(n * train_ratio)
    val_end = train_end + int(n * val_ratio)

    if train_end < 10 or val_end <= train_end or n - val_end < 5:
        raise InsufficientHistoryError("Dataset too small to form non-empty train/val/test splits.")

    return ChronologicalSplit(
        train=ordered.iloc[:train_end].copy().reset_index(drop=True),
        val=ordered.iloc[train_end:val_end].copy().reset_index(drop=True),
        test=ordered.iloc[val_end:].copy().reset_index(drop=True),
    )
