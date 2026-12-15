"""Abstract base interface for all SMART forecasting models."""

from abc import ABC, abstractmethod
from pathlib import Path

import numpy as np


class BaseForecaster(ABC):
    """Common interface: fit, walk-forward predict, and future forecast."""

    name: str = "base"

    @abstractmethod
    def fit(self, *args, **kwargs) -> "BaseForecaster":
        """Fit the model on training (and optional validation) data."""

    @abstractmethod
    def predict(self, *args, **kwargs) -> np.ndarray:
        """Produce one-step-ahead price predictions for the test window."""

    @abstractmethod
    def forecast(self, *args, **kwargs) -> np.ndarray:
        """Produce multi-step future price forecasts for a given horizon."""

    def save(self, path: Path) -> None:
        """Persist trained model artifact to disk."""
        path.parent.mkdir(parents=True, exist_ok=True)
