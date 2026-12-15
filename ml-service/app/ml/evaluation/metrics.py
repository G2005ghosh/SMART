"""Evaluation metrics: MAE, RMSE, and zero-safe MAPE."""

from dataclasses import dataclass

import numpy as np


@dataclass
class EvaluationMetrics:
    """Forecast accuracy metrics on a test window."""

    mae: float
    rmse: float
    mape: float | None
    excluded_mape_rows: int
    n_samples: int


def compute_metrics(y_true: np.ndarray, y_pred: np.ndarray) -> EvaluationMetrics:
    """Compute MAE, RMSE, and zero-safe MAPE.

    Rows where y_true == 0 are excluded from MAPE and counted in `excluded_mape_rows`.
    """
    actual = np.asarray(y_true, dtype=np.float64).ravel()
    pred = np.asarray(y_pred, dtype=np.float64).ravel()

    if len(actual) == 0 or len(actual) != len(pred):
        raise ValueError("y_true and y_pred must be non-empty arrays of equal length.")

    errors = actual - pred
    mae = float(np.mean(np.abs(errors)))
    rmse = float(np.sqrt(np.mean(errors**2)))

    non_zero_mask = actual != 0.0
    excluded_rows = int((~non_zero_mask).sum())
    if non_zero_mask.any():
        mape = float(np.mean(np.abs(errors[non_zero_mask] / actual[non_zero_mask])) * 100.0)
    else:
        mape = None

    return EvaluationMetrics(
        mae=mae,
        rmse=rmse,
        mape=mape,
        excluded_mape_rows=excluded_rows,
        n_samples=len(actual),
    )
