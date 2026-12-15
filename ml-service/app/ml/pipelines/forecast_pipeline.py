"""Load a saved model artifact and produce a future forecast."""

import re
from datetime import date
from pathlib import Path

import numpy as np
import pandas as pd

from app.core.config import Settings, get_settings
from app.core.exceptions import TrainingFailedError
from app.ml.models.arima_model import ARIMAForecaster
from app.ml.models.arimax_model import ARIMAXForecaster
from app.ml.models.lstm_model import GRUForecaster, LSTMForecaster
from app.utils.dates import generate_future_trading_dates, parse_iso_date


def _resolve_artifact_path(
    models_dir: Path,
    safe_ticker: str,
    req_start: date,
    req_end: date,
    model_version: str,
    model_name: str,
    ext: str,
    recent_prices: pd.DataFrame | None = None,
) -> Path | None:
    """Resolve an artifact path matching exact dates or actual trading-date bounds."""
    exact_name = (
        f"{safe_ticker}_{req_start.isoformat()}_{req_end.isoformat()}"
        f"_v{model_version}_{model_name}.{ext}"
    )
    exact_path = models_dir / exact_name
    if exact_path.exists():
        return exact_path

    if recent_prices is not None and not recent_prices.empty and "date" in recent_prices.columns:
        actual_start = str(recent_prices["date"].iloc[0])
        actual_end = str(recent_prices["date"].iloc[-1])
        actual_path = (
            models_dir
            / f"{safe_ticker}_{actual_start}_{actual_end}_v{model_version}_{model_name}.{ext}"
        )
        if actual_path.exists():
            return actual_path

    if not models_dir.exists():
        return None

    pattern = re.compile(
        rf"^{re.escape(safe_ticker)}_(\d{{4}}-\d{{2}}-\d{{2}})_(\d{{4}}-\d{{2}}-\d{{2}})"
        rf"_v{re.escape(model_version)}_{re.escape(model_name)}\.{re.escape(ext)}$"
    )
    candidates: list[tuple[int, date, Path]] = []
    for candidate in models_dir.glob(f"{safe_ticker}_*_*_v{model_version}_{model_name}.{ext}"):
        match = pattern.match(candidate.name)
        if not match:
            continue
        art_start = parse_iso_date(match.group(1))
        art_end = parse_iso_date(match.group(2))
        if req_start <= art_start <= art_end <= req_end:
            candidates.append(((art_end - art_start).days, art_end, candidate))

    if not candidates:
        return None
    candidates.sort(key=lambda item: (item[0], item[1]), reverse=True)
    return candidates[0][2]


def run_forecast_pipeline(
    ticker: str,
    model_name: str,
    start_date: str | date,
    end_date: str | date,
    horizon: int,
    recent_prices: pd.DataFrame | None = None,
    settings: Settings | None = None,
) -> dict:
    """Produce a future forecast from a previously saved model artifact."""
    cfg = settings or get_settings()
    req_start = parse_iso_date(start_date)
    req_end = parse_iso_date(end_date)
    safe_ticker = ticker.replace("^", "").replace("=", "_")
    ext = "keras" if model_name in {"lstm", "gru"} else "pkl"
    models_dir = Path(cfg.artifacts_dir) / "models"
    artifact_path = _resolve_artifact_path(
        models_dir=models_dir,
        safe_ticker=safe_ticker,
        req_start=req_start,
        req_end=req_end,
        model_version=cfg.model_version,
        model_name=model_name,
        ext=ext,
        recent_prices=recent_prices,
    )

    if artifact_path is None or not artifact_path.exists():
        raise TrainingFailedError(f"No saved model artifact found for {ticker} ({model_name}).")

    if model_name == "lstm":
        model = LSTMForecaster.load(artifact_path)
        if recent_prices is None or recent_prices.empty:
            raise TrainingFailedError("recent_prices required to forecast with LSTM.")
        values = model.forecast(recent_prices["close"].to_numpy(dtype=np.float64), horizon)
    elif model_name == "gru":
        model = GRUForecaster.load(artifact_path)
        if recent_prices is None or recent_prices.empty:
            raise TrainingFailedError("recent_prices required to forecast with GRU.")
        values = model.forecast(recent_prices["close"].to_numpy(dtype=np.float64), horizon)
    elif model_name == "arima":
        model = ARIMAForecaster.load(artifact_path)
        values = model.forecast(horizon)
    elif model_name == "arimax":
        model = ARIMAXForecaster.load(artifact_path)
        values = model.forecast(horizon)
    else:
        raise TrainingFailedError(f"Unsupported model for forecast: {model_name}")

    future_dates = [
        d.isoformat() for d in generate_future_trading_dates(parse_iso_date(end_date), horizon)
    ]
    return {
        "ticker": ticker,
        "model": model_name,
        "horizon": horizon,
        "dates": future_dates,
        "predictions": [float(v) for v in values],
    }
