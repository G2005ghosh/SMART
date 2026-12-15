"""Unit tests for MAE, RMSE, and zero-safe MAPE."""

import numpy as np

from app.ml.evaluation.metrics import compute_metrics


def test_metrics_match_hand_calculation():
    y_true = np.array([10.0, 20.0, 30.0])
    y_pred = np.array([12.0, 18.0, 33.0])
    res = compute_metrics(y_true, y_pred)
    assert np.isclose(res.mae, (2.0 + 2.0 + 3.0) / 3.0)
    assert np.isclose(res.rmse, np.sqrt((4.0 + 4.0 + 9.0) / 3.0))
    expected_mape = np.mean([2.0 / 10.0, 2.0 / 20.0, 3.0 / 30.0]) * 100.0
    assert np.isclose(res.mape, expected_mape)
    assert res.excluded_mape_rows == 0


def test_mape_excludes_zero_actuals():
    y_true = np.array([0.0, 10.0, 20.0])
    y_pred = np.array([1.0, 12.0, 20.0])
    res = compute_metrics(y_true, y_pred)
    assert res.excluded_mape_rows == 1
    assert np.isclose(res.mape, 10.0)
