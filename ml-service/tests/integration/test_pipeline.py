"""Integration test for training pipeline on fixture series with shared test dates."""

import numpy as np

from app.core.config import Settings
from app.ml.pipelines.forecast_pipeline import run_forecast_pipeline
from app.ml.pipelines.training_pipeline import run_training_pipeline


def test_training_pipeline_shared_test_window_and_arimax(sample_price_df, tmp_path):
    # Create synthetic articles aligned to sample_price_df dates so ARIMAX also runs
    rng = np.random.default_rng(123)
    articles = [
        {
            "published_at": f"{d}T12:00:00Z",
            "label": "positive" if i % 2 == 0 else "negative",
            "positive": 0.8 if i % 2 == 0 else 0.1,
            "negative": 0.1 if i % 2 == 0 else 0.8,
            "net_score": float(rng.uniform(-0.8, 0.8)),
        }
        for i, d in enumerate(sample_price_df["date"].tolist())
    ]

    settings = Settings(artifacts_dir=tmp_path, sequence_length=10)
    result = run_training_pipeline(
        ticker="TEST",
        price_df=sample_price_df,
        models=["lstm", "gru", "arima", "arimax"],
        horizon=5,
        articles=articles,
        settings=settings,
    )

    models_evaluated = {m["model"] for m in result["metrics"]}
    assert {"naive_baseline", "lstm", "gru", "arima", "arimax"}.issubset(models_evaluated)
    assert len(result["future_dates"]) == 5
    assert (
        result["test_predictions"]["arima"]["dates"]
        == result["test_predictions"]["naive_baseline"]["dates"]
    )
    assert "sentiment_coefficient" in result["model_metadata"]["arimax"]


def test_forecast_pipeline_resolves_non_trading_boundary_dates(sample_price_df, tmp_path):
    settings = Settings(artifacts_dir=tmp_path, sequence_length=10)
    run_training_pipeline(
        ticker="TEST",
        price_df=sample_price_df,
        models=["arima"],
        horizon=5,
        settings=settings,
    )

    # sample_price_df spans 2025-01-02 to 2025-06-18; query with non-trading boundary dates
    fc = run_forecast_pipeline(
        ticker="TEST",
        model_name="arima",
        start_date="2025-01-01",
        end_date="2025-06-21",
        horizon=5,
        settings=settings,
    )
    assert len(fc["predictions"]) == 5
    assert len(fc["dates"]) == 5


def test_training_pipeline_skips_failing_arima_and_arimax(sample_price_df, tmp_path, monkeypatch):
    from app.ml.models.arima_model import ARIMAForecaster
    from app.ml.models.arimax_model import ARIMAXForecaster

    def fail_arima(self, *args, **kwargs):
        raise np.linalg.LinAlgError("Singular matrix")

    def fail_arimax(self, *args, **kwargs):
        raise ValueError("Non-finite exog")

    monkeypatch.setattr(ARIMAForecaster, "fit", fail_arima)
    monkeypatch.setattr(ARIMAXForecaster, "fit", fail_arimax)

    articles = [
        {
            "published_at": f"{d}T12:00:00Z",
            "label": "positive",
            "positive": 0.8,
            "negative": 0.1,
            "net_score": 0.7,
        }
        for d in sample_price_df["date"].tolist()
    ]
    settings = Settings(artifacts_dir=tmp_path, sequence_length=10)
    result = run_training_pipeline(
        ticker="TEST",
        price_df=sample_price_df,
        models=["arima", "arimax"],
        horizon=5,
        articles=articles,
        settings=settings,
    )
    assert any("ARIMA skipped" in w for w in result["warnings"])
    assert any("ARIMAX skipped" in w for w in result["warnings"])
    assert [m["model"] for m in result["metrics"]] == ["naive_baseline"]
