"""Naive baseline forecaster: tomorrow equals today (random walk)."""

from pathlib import Path

import numpy as np

from app.ml.models.base import BaseForecaster


class NaiveBaseline(BaseForecaster):
    """Predicts that tomorrow's price equals today's closing price."""

    name = "naive_baseline"

    def __init__(self) -> None:
        self.last_price: float = 0.0

    def fit(self, train_prices: np.ndarray) -> "NaiveBaseline":
        """Record the last training price."""
        arr = np.asarray(train_prices, dtype=np.float64)
        self.last_price = float(arr[-1]) if len(arr) > 0 else 0.0
        return self

    def predict(self, prev_prices: np.ndarray) -> np.ndarray:
        """One-step-ahead prediction: P_hat[t] = P[t-1]."""
        return np.asarray(prev_prices, dtype=np.float64).copy()

    def forecast(self, last_price: float, horizon: int) -> np.ndarray:
        """Flat future forecast equal to the latest known closing price."""
        return np.full(shape=(horizon,), fill_value=float(last_price), dtype=np.float64)

    def save(self, path: Path) -> None:
        """Naive baseline has no learned weights to persist."""
        super().save(path)
