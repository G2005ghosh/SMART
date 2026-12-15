"""Shared one-step-ahead walk-forward evaluation across all models."""

from dataclasses import dataclass

import numpy as np

from app.ml.evaluation.metrics import EvaluationMetrics, compute_metrics


@dataclass
class ModelEvaluationResult:
    """Aligned test predictions and metrics for a single model."""

    model: str
    dates: list[str]
    actuals: list[float]
    predictions: list[float]
    metrics: EvaluationMetrics


def evaluate_walk_forward(
    model_name: str,
    test_dates: list[str],
    y_true: np.ndarray,
    y_pred: np.ndarray,
) -> ModelEvaluationResult:
    """Package aligned walk-forward predictions and compute metrics on shared test dates."""
    actual = np.asarray(y_true, dtype=np.float64).ravel()
    pred = np.asarray(y_pred, dtype=np.float64).ravel()
    if len(test_dates) != len(actual) or len(actual) != len(pred):
        raise ValueError("test_dates, y_true, and y_pred must have the same length.")

    metrics = compute_metrics(actual, pred)
    return ModelEvaluationResult(
        model=model_name,
        dates=list(test_dates),
        actuals=[float(v) for v in actual],
        predictions=[float(v) for v in pred],
        metrics=metrics,
    )
