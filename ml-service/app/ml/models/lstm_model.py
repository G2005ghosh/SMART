"""Shared Keras sequence-model forecaster base for LSTM and GRU on scaled log returns."""

import pickle
from pathlib import Path

import numpy as np

from app.core.exceptions import TrainingFailedError
from app.ml.models.base import BaseForecaster
from app.ml.preprocessing.features import compute_log_returns
from app.ml.preprocessing.scaling import TrainOnlyScaler
from app.ml.preprocessing.windowing import create_sequences


class _KerasSequenceForecaster(BaseForecaster):
    """Trains a 2-layer recurrent network on scaled log returns."""

    cell_type: str = "lstm"

    def __init__(
        self,
        sequence_length: int = 60,
        units: int = 64,
        epochs: int = 25,
        batch_size: int = 16,
        seed: int = 42,
    ) -> None:
        self.sequence_length = sequence_length
        self.units = units
        self.epochs = epochs
        self.batch_size = batch_size
        self.seed = seed
        self.scaler = TrainOnlyScaler(method="minmax")
        self.model = None
        self.effective_seq_len = sequence_length

    def _build_model(self, seq_len: int):
        try:
            import tensorflow as tf
        except ImportError as exc:
            raise TrainingFailedError(
                "TensorFlow is required for LSTM/GRU models but is not installed."
            ) from exc

        tf.keras.utils.set_random_seed(self.seed)
        np.random.seed(self.seed)

        layer_cls = tf.keras.layers.LSTM if self.cell_type == "lstm" else tf.keras.layers.GRU
        model = tf.keras.Sequential(
            [
                tf.keras.layers.Input(shape=(seq_len, 1)),
                layer_cls(self.units, return_sequences=True),
                tf.keras.layers.Dropout(0.2),
                layer_cls(max(32, self.units // 2), return_sequences=False),
                tf.keras.layers.Dense(1),
            ]
        )
        model.compile(optimizer="adam", loss="mse")
        return model

    def fit(
        self,
        train_prices: np.ndarray,
        val_prices: np.ndarray,
    ) -> "_KerasSequenceForecaster":
        """Fit scaler on train log returns and train recurrent model with early stopping."""
        import tensorflow as tf

        train_ret = compute_log_returns(train_prices).dropna().to_numpy(dtype=np.float64)
        val_ret = compute_log_returns(
            np.concatenate([train_prices[-1:], val_prices])
        ).dropna().to_numpy(dtype=np.float64)

        self.effective_seq_len = min(self.sequence_length, max(5, len(train_ret) // 3))
        self.scaler.fit(train_ret)

        train_scaled = self.scaler.transform(train_ret)
        val_context = np.concatenate(
            [train_scaled[-self.effective_seq_len :], self.scaler.transform(val_ret)]
        )

        x_train, y_train = create_sequences(train_scaled, self.effective_seq_len)
        x_val, y_val = create_sequences(val_context, self.effective_seq_len)

        if len(x_train) == 0:
            raise TrainingFailedError("Insufficient training sequences for recurrent model.")

        self.model = self._build_model(self.effective_seq_len)
        callbacks = [
            tf.keras.callbacks.EarlyStopping(
                monitor="val_loss" if len(x_val) > 0 else "loss",
                patience=5,
                restore_best_weights=True,
            )
        ]
        fit_kwargs: dict = {
            "epochs": self.epochs,
            "batch_size": self.batch_size,
            "verbose": 0,
            "shuffle": False,
            "callbacks": callbacks,
        }
        if len(x_val) > 0:
            fit_kwargs["validation_data"] = (x_val, y_val)

        self.model.fit(x_train, y_train, **fit_kwargs)
        return self

    def predict(self, context_prices: np.ndarray, test_prices: np.ndarray) -> np.ndarray:
        """Walk-forward one-step-ahead price predictions on test_prices."""
        if self.model is None:
            raise TrainingFailedError(f"{self.name} must be fitted before predict().")

        full_prices = np.concatenate([context_prices, test_prices])
        full_ret = compute_log_returns(full_prices).dropna().to_numpy(dtype=np.float64)
        scaled_ret = self.scaler.transform(full_ret)

        n_test = len(test_prices)
        start_idx = len(scaled_ret) - n_test
        preds: list[float] = []

        for i in range(n_test):
            end_pos = start_idx + i
            seq = scaled_ret[end_pos - self.effective_seq_len : end_pos]
            if len(seq) < self.effective_seq_len:
                pad = np.zeros(self.effective_seq_len - len(seq), dtype=np.float64)
                seq = np.concatenate([pad, seq])
            x_in = seq.reshape(1, self.effective_seq_len, 1)
            pred_scaled = float(self.model.predict(x_in, verbose=0)[0, 0])
            pred_ret = float(self.scaler.inverse_transform(np.array([pred_scaled]))[0])
            prev_price = float(full_prices[len(context_prices) + i - 1])
            preds.append(prev_price * float(np.exp(np.clip(pred_ret, -0.25, 0.25))))

        return np.asarray(preds, dtype=np.float64)

    def forecast(self, recent_prices: np.ndarray, horizon: int) -> np.ndarray:
        """Iteratively forecast `horizon` future prices from recent_prices."""
        if self.model is None:
            raise TrainingFailedError(f"{self.name} must be fitted before forecast().")

        ret = compute_log_returns(recent_prices).dropna().to_numpy(dtype=np.float64)
        scaled = list(self.scaler.transform(ret)[-self.effective_seq_len :])
        while len(scaled) < self.effective_seq_len:
            scaled.insert(0, 0.0)

        last_price = float(recent_prices[-1])
        forecasts: list[float] = []
        for _ in range(horizon):
            x_in = np.asarray(scaled[-self.effective_seq_len :], dtype=np.float64).reshape(
                1, self.effective_seq_len, 1
            )
            pred_scaled = float(self.model.predict(x_in, verbose=0)[0, 0])
            pred_ret = float(self.scaler.inverse_transform(np.array([pred_scaled]))[0])
            next_price = last_price * float(np.exp(np.clip(pred_ret, -0.25, 0.25)))
            forecasts.append(next_price)
            scaled.append(pred_scaled)
            last_price = next_price

        return np.asarray(forecasts, dtype=np.float64)

    def save(self, path: Path) -> None:
        """Save Keras model (.keras) and scaler/metadata alongside it."""
        super().save(path)
        if self.model is not None:
            self.model.save(path)
        meta_path = path.with_suffix(".meta.pkl")
        with open(meta_path, "wb") as f:
            pickle.dump(
                {
                    "scaler": self.scaler,
                    "effective_seq_len": self.effective_seq_len,
                    "units": self.units,
                    "seed": self.seed,
                },
                f,
            )

    @classmethod
    def load(cls, path: Path) -> "_KerasSequenceForecaster":
        """Load saved Keras model and scaler metadata."""
        import tensorflow as tf

        instance = cls()
        instance.model = tf.keras.models.load_model(path)
        meta_path = path.with_suffix(".meta.pkl")
        if meta_path.exists():
            with open(meta_path, "rb") as f:
                meta = pickle.load(f)
            instance.scaler = meta["scaler"]
            instance.effective_seq_len = meta["effective_seq_len"]
            instance.units = meta["units"]
            instance.seed = meta["seed"]
        return instance


class LSTMForecaster(_KerasSequenceForecaster):
    """Keras LSTM forecaster trained on scaled log returns."""

    name = "lstm"
    cell_type = "lstm"


class GRUForecaster(_KerasSequenceForecaster):
    """Keras GRU forecaster trained on scaled log returns."""

    name = "gru"
    cell_type = "gru"
