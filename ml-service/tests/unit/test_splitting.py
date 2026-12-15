"""Unit tests for chronological splitting and train-only scaling."""

import numpy as np

from app.ml.preprocessing.scaling import TrainOnlyScaler
from app.ml.preprocessing.splitting import chronological_split


def test_chronological_split_preserves_order(sample_price_df):
    split = chronological_split(sample_price_df, 0.70, 0.15, 0.15)
    assert split.train["date"].max() < split.val["date"].min()
    assert split.val["date"].max() < split.test["date"].min()
    assert len(split.train) + len(split.val) + len(split.test) == len(sample_price_df)


def test_scaler_fits_on_train_only():
    train = np.array([1.0, 2.0, 3.0, 4.0])
    test = np.array([100.0, 200.0])

    scaler = TrainOnlyScaler(method="standard").fit(train)
    assert np.isclose(scaler._scaler.mean_[0], 2.5)
    transformed_test = scaler.transform(test)
    assert transformed_test[0] > 50.0
