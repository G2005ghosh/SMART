"""Feature scaling fitted strictly on the training split."""

import numpy as np
from sklearn.preprocessing import MinMaxScaler, StandardScaler


class TrainOnlyScaler:
    """Wrapper around scikit-learn scalers that enforces fit on train only."""

    def __init__(self, method: str = "minmax") -> None:
        if method == "standard":
            self._scaler = StandardScaler()
        elif method == "minmax":
            self._scaler = MinMaxScaler(feature_range=(-1.0, 1.0))
        else:
            raise ValueError(f"Unsupported scaling method: {method}")
        self._is_fitted = False

    def fit(self, train_values: np.ndarray) -> "TrainOnlyScaler":
        """Fit scaler parameters on training values only."""
        arr = np.asarray(train_values, dtype=np.float64).reshape(-1, 1)
        self._scaler.fit(arr)
        self._is_fitted = True
        return self

    def transform(self, values: np.ndarray) -> np.ndarray:
        """Transform values using parameters fitted on train."""
        if not self._is_fitted:
            raise RuntimeError("Scaler must be fitted on training data before transform.")
        arr = np.asarray(values, dtype=np.float64).reshape(-1, 1)
        return self._scaler.transform(arr).ravel()

    def inverse_transform(self, scaled_values: np.ndarray) -> np.ndarray:
        """Invert scaling back to original units."""
        if not self._is_fitted:
            raise RuntimeError("Scaler must be fitted on training data before inverse_transform.")
        arr = np.asarray(scaled_values, dtype=np.float64).reshape(-1, 1)
        return self._scaler.inverse_transform(arr).ravel()
