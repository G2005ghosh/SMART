"""End-to-end training and walk-forward evaluation pipeline."""

from pathlib import Path

import numpy as np
import pandas as pd

from app.core.config import Settings, get_settings
from app.core.exceptions import TrainingFailedError
from app.ml.evaluation.model_selection import select_best_model
from app.ml.evaluation.walk_forward import ModelEvaluationResult, evaluate_walk_forward
from app.ml.models.arima_model import ARIMAForecaster
from app.ml.models.arimax_model import ARIMAXForecaster
from app.ml.models.lstm_model import GRUForecaster, LSTMForecaster
from app.ml.models.naive_baseline import NaiveBaseline
from app.ml.preprocessing.cleaning import clean_ohlcv
from app.ml.preprocessing.splitting import chronological_split
from app.ml.sentiment.alignment import align_and_lag_sentiment
from app.utils.dates import generate_future_trading_dates, parse_iso_date


def _artifact_filename(
    ticker: str,
    start_date: str,
    end_date: str,
    version: str,
    model_name: str,
    ext: str,
) -> str:
    safe_ticker = ticker.replace("^", "").replace("=", "_")
    return f"{safe_ticker}_{start_date}_{end_date}_v{version}_{model_name}.{ext}"


def run_training_pipeline(
    ticker: str,
    price_df: pd.DataFrame,
    models: list[str],
    horizon: int = 7,
    articles: list[dict] | None = None,
    settings: Settings | None = None,
    metric_for_selection: str = "rmse",
) -> dict:
    """Train requested models on a chronological split and evaluate on a shared test window."""
    cfg = settings or get_settings()
    cleaned_df, cleaning_report = clean_ohlcv(price_df)
    split = chronological_split(
        cleaned_df,
        train_ratio=cfg.train_ratio,
        val_ratio=cfg.val_ratio,
        test_ratio=cfg.test_ratio,
    )

    train_prices = split.train["close"].to_numpy(dtype=np.float64)
    val_prices = split.val["close"].to_numpy(dtype=np.float64)
    test_prices = split.test["close"].to_numpy(dtype=np.float64)
    test_dates = split.test["date"].tolist()

    start_date = str(cleaned_df["date"].iloc[0])
    end_date = str(cleaned_df["date"].iloc[-1])
    models_dir = Path(cfg.artifacts_dir) / "models"
    models_dir.mkdir(parents=True, exist_ok=True)

    eval_results: list[ModelEvaluationResult] = []
    future_forecasts: dict[str, list[float]] = {}
    model_metadata: dict[str, dict] = {}
    warnings_list: list[str] = []

    # 1. Always evaluate Naive Baseline on the shared test window
    baseline = NaiveBaseline().fit(np.concatenate([train_prices, val_prices]))
    prev_test_prices = np.concatenate([val_prices[-1:], test_prices[:-1]])
    baseline_preds = baseline.predict(prev_test_prices)
    eval_results.append(
        evaluate_walk_forward("naive_baseline", test_dates, test_prices, baseline_preds)
    )
    future_forecasts["naive_baseline"] = [
        float(v) for v in baseline.forecast(float(test_prices[-1]), horizon)
    ]

    requested = [m.lower() for m in models]
    train_val_prices = np.concatenate([train_prices, val_prices])

    # 2. LSTM / GRU (trained on scaled log returns)
    for seq_name, seq_cls in [("lstm", LSTMForecaster), ("gru", GRUForecaster)]:
        if seq_name not in requested:
            continue
        try:
            forecaster = seq_cls(
                sequence_length=cfg.sequence_length,
                seed=cfg.random_seed,
            )
            forecaster.fit(train_prices, val_prices)
            preds = forecaster.predict(train_val_prices, test_prices)
            eval_results.append(evaluate_walk_forward(seq_name, test_dates, test_prices, preds))
            recent_prices = cleaned_df["close"].to_numpy(dtype=np.float64)
            fc = forecaster.forecast(recent_prices, horizon)
            future_forecasts[seq_name] = [float(v) for v in fc]

            artifact_path = models_dir / _artifact_filename(
                ticker, start_date, end_date, cfg.model_version, seq_name, "keras"
            )
            forecaster.save(artifact_path)
            model_metadata[seq_name] = {
                "sequence_length": forecaster.effective_seq_len,
                "artifact": str(artifact_path.name),
            }
        except TrainingFailedError as exc:
            warnings_list.append(f"{seq_name.upper()} skipped: {exc.message}")

    # 3. ARIMA (order selected on train only; walk-forward on test)
    if "arima" in requested:
        try:
            arima = ARIMAForecaster()
            arima.fit(train_val_prices)
            arima_preds = arima.predict(test_prices)
            eval_results.append(
                evaluate_walk_forward("arima", test_dates, test_prices, arima_preds)
            )
            future_forecasts["arima"] = [float(v) for v in arima.forecast(horizon)]
            artifact_path = models_dir / _artifact_filename(
                ticker, start_date, end_date, cfg.model_version, "arima", "pkl"
            )
            arima.save(artifact_path)
            model_metadata["arima"] = {
                "order": list(arima.order),
                "artifact": str(artifact_path.name),
            }
        except (TrainingFailedError, np.linalg.LinAlgError, ValueError) as exc:
            detail = exc.message if isinstance(exc, TrainingFailedError) else str(exc)
            warnings_list.append(f"ARIMA skipped: {detail}")

    # 4. ARIMAX (uses lagged daily sentiment on overlap window)
    sentiment_coverage = {
        "days_with_sentiment": 0,
        "test_days": len(test_dates),
        "overlap_start": None,
        "overlap_end": None,
    }
    if "arimax" in requested:
        all_dates = cleaned_df["date"].tolist()
        aligned = align_and_lag_sentiment(articles or [], all_dates, ticker=ticker)
        merged = cleaned_df[["date", "close"]].merge(aligned, on="date", how="left")
        valid_sent = merged.dropna(subset=["sentiment_lag_1"]).reset_index(drop=True)
        sentiment_coverage["days_with_sentiment"] = len(valid_sent)

        if len(valid_sent) >= 20:
            try:
                sent_split = chronological_split(
                    valid_sent,
                    train_ratio=cfg.train_ratio,
                    val_ratio=cfg.val_ratio,
                    test_ratio=cfg.test_ratio,
                    min_rows=20,
                )
                s_train_val = pd.concat([sent_split.train, sent_split.val], ignore_index=True)
                arimax = ARIMAXForecaster()
                arimax.fit(
                    s_train_val["close"].to_numpy(dtype=np.float64),
                    s_train_val["sentiment_lag_1"].to_numpy(dtype=np.float64),
                )
                arimax_preds = arimax.predict(
                    sent_split.test["close"].to_numpy(dtype=np.float64),
                    sent_split.test["sentiment_lag_1"].to_numpy(dtype=np.float64),
                )
                arimax_test_dates = sent_split.test["date"].tolist()
                eval_results.append(
                    evaluate_walk_forward(
                        "arimax",
                        arimax_test_dates,
                        sent_split.test["close"].to_numpy(dtype=np.float64),
                        arimax_preds,
                    )
                )
                future_forecasts["arimax"] = [float(v) for v in arimax.forecast(horizon)]
                sentiment_coverage["overlap_start"] = str(valid_sent["date"].iloc[0])
                sentiment_coverage["overlap_end"] = str(valid_sent["date"].iloc[-1])

                artifact_path = models_dir / _artifact_filename(
                    ticker, start_date, end_date, cfg.model_version, "arimax", "pkl"
                )
                arimax.save(artifact_path)
                model_metadata["arimax"] = {
                    "order": list(arimax.order),
                    "sentiment_coefficient": arimax.sentiment_coefficient,
                    "artifact": str(artifact_path.name),
                }
            except (TrainingFailedError, np.linalg.LinAlgError, ValueError) as exc:
                detail = exc.message if isinstance(exc, TrainingFailedError) else str(exc)
                warnings_list.append(f"ARIMAX skipped: {detail}")
        else:
            warnings_list.append(
                "ARIMAX skipped: fewer than 20 trading days have lagged sentiment coverage."
            )

    selection = select_best_model(eval_results, metric=metric_for_selection)
    future_dates = [
        d.isoformat() for d in generate_future_trading_dates(parse_iso_date(end_date), horizon)
    ]

    return {
        "ticker": ticker,
        "date_range": {"start": start_date, "end": end_date},
        "test_window": {"start": test_dates[0], "end": test_dates[-1], "count": len(test_dates)},
        "horizon": horizon,
        "future_dates": future_dates,
        "model_version": cfg.model_version,
        "cleaning_report": {
            "initial_rows": cleaning_report.initial_rows,
            "final_rows": cleaning_report.final_rows,
            "duplicates_removed": cleaning_report.duplicates_removed,
            "invalid_rows_removed": cleaning_report.invalid_rows_removed,
            "missing_values_filled": cleaning_report.missing_values_filled,
        },
        "metrics": [
            {
                "model": r.model,
                "mae": r.metrics.mae,
                "rmse": r.metrics.rmse,
                "mape": r.metrics.mape,
                "excluded_mape_rows": r.metrics.excluded_mape_rows,
                "n_samples": r.metrics.n_samples,
                "test_start": r.dates[0],
                "test_end": r.dates[-1],
            }
            for r in eval_results
        ],
        "selection": {
            "metric": selection.metric,
            "best_model": selection.best_model,
            "beats_baseline": selection.beats_baseline,
            "baseline_value": selection.baseline_value,
            "best_value": selection.best_value,
        },
        "test_predictions": {
            r.model: {
                "dates": r.dates,
                "actuals": r.actuals,
                "predictions": r.predictions,
            }
            for r in eval_results
        },
        "future_forecasts": future_forecasts,
        "model_metadata": model_metadata,
        "sentiment_coverage": sentiment_coverage,
        "warnings": warnings_list,
    }
