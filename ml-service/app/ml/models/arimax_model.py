"""ARIMAX forecaster using lagged daily sentiment as an exogenous regressor."""

import pickle
import warnings
from pathlib import Path

import numpy as np
from statsmodels.tsa.statespace.sarimax import SARIMAX

from app.core.exceptions import TrainingFailedError
from app.ml.models.base import BaseForecaster
from app.ml.preprocessing.stationarity import check_stationarity


class ARIMAXForecaster(BaseForecaster):
    """ARIMA with lagged daily sentiment as an exogenous input."""

    name = "arimax"

    def __init__(self, max_p: int = 2, max_q: int = 2) -> None:
        self.max_p = max_p
        self.max_q = max_q
        self.order: tuple[int, int, int] = (1, 1, 0)
        self.fitted_result = None
        self.sentiment_coefficient: float | None = None
        self.last_exog: float = 0.0

    def fit(self, train_prices: np.ndarray, train_exog: np.ndarray) -> "ARIMAXForecaster":
        """Fit SARIMAX on training prices and lagged sentiment exogenous values."""
        y = np.asarray(train_prices, dtype=np.float64)
        x = np.asarray(train_exog, dtype=np.float64).reshape(-1, 1)

        if len(y) < 12 or len(y) != len(x):
            raise TrainingFailedError("Insufficient or misaligned observations for ARIMAX.")

        stat = check_stationarity(y)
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
                            y,
                            exog=x,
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
                    y,
                    exog=x,
                    order=best_order,
                    enforce_stationarity=False,
                    enforce_invertibility=False,
                )
                best_res = model.fit(disp=False, maxiter=100)

        self.order = best_order
        self.fitted_result = best_res
        self.last_exog = float(x[-1, 0])

        # Extract the exogenous sentiment coefficient from fitted params
        if hasattr(best_res, "params") and len(best_res.params) > 0:
            self.sentiment_coefficient = float(best_res.params[0])
        return self

    def predict(self, test_prices: np.ndarray, test_exog: np.ndarray) -> np.ndarray:
        """One-step-ahead walk-forward predictions on test_prices with test_exog."""
        if self.fitted_result is None:
            raise TrainingFailedError("ARIMAXForecaster must be fitted before predict().")

        x_test = np.asarray(test_exog, dtype=np.float64).reshape(-1, 1)
        preds: list[float] = []
        current_res = self.fitted_result

        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            for idx, actual in enumerate(test_prices):
                exog_step = x_test[idx : idx + 1]
                fc = current_res.forecast(steps=1, exog=exog_step)
                preds.append(float(fc[0]))
                current_res = current_res.append([float(actual)], exog=exog_step, refit=False)

        self.fitted_result = current_res
        if len(x_test) > 0:
            self.last_exog = float(x_test[-1, 0])
        return np.asarray(preds, dtype=np.float64)

    def forecast(self, horizon: int, future_exog: np.ndarray | None = None) -> np.ndarray:
        """Multi-step future forecast using future_exog or last observed lagged sentiment."""
        if self.fitted_result is None:
            raise TrainingFailedError("ARIMAXForecaster must be fitted before forecast().")

        if future_exog is None:
            exog = np.full((horizon, 1), self.last_exog, dtype=np.float64)
        else:
            exog = np.asarray(future_exog, dtype=np.float64).reshape(horizon, 1)

        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            fc = self.fitted_result.forecast(steps=horizon, exog=exog)
        return np.asarray(fc, dtype=np.float64)

    def save(self, path: Path) -> None:
        """Save fitted ARIMAX state and sentiment coefficient."""
        super().save(path)
        with open(path, "wb") as f:
            pickle.dump(
                {
                    "order": self.order,
                    "fitted_result": self.fitted_result,
                    "sentiment_coefficient": self.sentiment_coefficient,
                    "last_exog": self.last_exog,
                },
                f,
            )

    @classmethod
    def load(cls, path: Path) -> "ARIMAXForecaster":
        """Load saved ARIMAX state from pickle."""
        with open(path, "rb") as f:
            payload = pickle.load(f)
        instance = cls()
        instance.order = payload["order"]
        instance.fitted_result = payload["fitted_result"]
        instance.sentiment_coefficient = payload["sentiment_coefficient"]
        instance.last_exog = payload["last_exog"]
        return instance
