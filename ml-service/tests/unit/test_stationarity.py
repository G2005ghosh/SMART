"""Unit tests for ADF stationarity check."""

import numpy as np

from app.ml.preprocessing.stationarity import check_stationarity


def test_stationarity_detects_non_stationary_random_walk():
    rng = np.random.default_rng(7)
    rw = np.cumsum(rng.normal(0.0, 1.0, size=120)) + 100.0
    res = check_stationarity(rw)
    assert res.recommended_d >= 1
