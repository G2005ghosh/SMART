"""ARIMA forecaster with train-only order selection and walk-forward evaluation."""

import pickle
import warnings
from pathlib import Path

import numpy as np
from statsmodels.tsa.statespace.sarimax import SARIMAX

from app.core.exceptions import TrainingFailedError
from app.ml.models.base import BaseForecaster
from app.ml.preprocessing.stationarity import check_stationarity


class ARIMAForecaster(BaseForecaster):
    """Statistical ARIMA forecaster using statsmodels SARIMAX."""

    name = "arima"

    def __init__(self, max_p: int = 2, max_q: int = 2) -> None:
        self.max_p = max_p
        self.max_q = max_q
        self.order: tuple[int, int, int] = (1, 1, 0)
        self.fitted_result = None

    def fit(self, train_prices: np.ndarray) -> "ARIMAForecaster":
        """Select (p, d, q) on training prices only and fit SARIMAX."""
        series = np.asarray(train_prices, dtype=np.float64)
        if len(series) < 15:
            raise TrainingFailedError("At least 15 training observations required for ARIMA.")

        stat = check_stationarity(series)
        d = stat.recommended_d

        best_aic = float("inf")
        best_order = (1, d, 0)
        best_res = None

        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            for p in range(self.max_p + 1):
                for q in range(self.max_q + 1):
                    if p == 0 and q == 0:
                        continue
                    try:
                        model = SARIMAX(
                            series,
                            order=(p, d, q),
                            enforce_stationarity=False,
                            enforce_invertibility=False,
                        )
                        res = model.fit(disp=False, maxiter=100)
                        if np.isfinite(res.aic) and res.aic < best_aic:
                            best_aic = float(res.aic)
                            best_order = (p, d, q)
                            best_res = res
                    except Exception:
                        continue

            if best_res is None:
                model = SARIMAX(
                    series,
                    order=best_order,
                    enforce_stationarity=False,
                    enforce_invertibility=False,
                )
                best_res = model.fit(disp=False, maxiter=100)

        self.order = best_order
        self.fitted_result = best_res
        return self

    def predict(self, test_prices: np.ndarray) -> np.ndarray:
        """One-step-ahead walk-forward predictions on test_prices."""
        if self.fitted_result is None:
            raise TrainingFailedError("ARIMAForecaster must be fitted before predict().")

        preds: list[float] = []
        current_res = self.fitted_result
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            for actual in test_prices:
                fc = current_res.forecast(steps=1)
                preds.append(float(fc[0]))
                current_res = current_res.append([float(actual)], refit=False)

        self.fitted_result = current_res
        return np.asarray(preds, dtype=np.float64)

    def forecast(self, horizon: int) -> np.ndarray:
        """Multi-step future forecast from the latest fitted state."""
        if self.fitted_result is None:
            raise TrainingFailedError("ARIMAForecaster must be fitted before forecast().")
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            fc = self.fitted_result.forecast(steps=horizon)
        return np.asarray(fc, dtype=np.float64)

    def save(self, path: Path) -> None:
        """Save fitted ARIMA state to pickle."""
        super().save(path)
        with open(path, "wb") as f:
            pickle.dump({"order": self.order, "fitted_result": self.fitted_result}, f)

    @classmethod
    def load(cls, path: Path) -> "ARIMAForecaster":
        """Load saved ARIMA state from pickle."""
        with open(path, "rb") as f:
            payload = pickle.load(f)
        instance = cls()
        instance.order = payload["order"]
        instance.fitted_result = payload["fitted_result"]
        return instance
