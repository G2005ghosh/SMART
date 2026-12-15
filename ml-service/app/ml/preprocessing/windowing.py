"""Sliding window sequence builder for LSTM and GRU models."""

import numpy as np


def create_sequences(
    series: np.ndarray, sequence_length: int = 60
) -> tuple[np.ndarray, np.ndarray]:
    """Convert a 1D series into (X, y) supervised sequences of shape (N, sequence_length, 1)."""
    arr = np.asarray(series, dtype=np.float64).ravel()
    if len(arr) <= sequence_length:
        return np.empty((0, sequence_length, 1), dtype=np.float64), np.empty((0,), dtype=np.float64)

    xs: list[np.ndarray] = []
    ys: list[float] = []
    for i in range(sequence_length, len(arr)):
        xs.append(arr[i - sequence_length : i])
        ys.append(float(arr[i]))

    x_arr = np.asarray(xs, dtype=np.float64).reshape(-1, sequence_length, 1)
    y_arr = np.asarray(ys, dtype=np.float64)
    return x_arr, y_arr
