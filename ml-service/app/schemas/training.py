"""Pydantic schemas for training job creation and status polling."""

from datetime import date

from pydantic import BaseModel, Field, field_validator

from app.utils.validators import ALLOWED_METRICS, ALLOWED_MODELS, validate_horizon, validate_ticker


class TrainingPriceRow(BaseModel):
    """Optional pre-fetched OHLCV row passed by the backend."""

    date: str
    open: float
    high: float
    low: float
    close: float
    adj_close: float | None = None
    volume: float = 0.0


class TrainingArticleRow(BaseModel):
    """Optional scored article passed by the backend for ARIMAX."""

    published_at: str
    label: str = "neutral"
    positive: float = 0.0
    negative: float = 0.0
    net_score: float | None = None


class TrainRequest(BaseModel):
    """Request body for POST /internal/train."""

    ticker: str
    start_date: date
    end_date: date
    models: list[str] = Field(default_factory=lambda: ["lstm", "gru", "arima", "arimax"])
    horizon: int = 7
    metric: str = "rmse"
    prices: list[TrainingPriceRow] | None = None
    articles: list[TrainingArticleRow] | None = None

    @field_validator("ticker")
    @classmethod
    def check_ticker(cls, v: str) -> str:
        return validate_ticker(v)

    @field_validator("horizon")
    @classmethod
    def check_horizon(cls, v: int) -> int:
        return validate_horizon(v)

    @field_validator("models")
    @classmethod
    def check_models(cls, v: list[str]) -> list[str]:
        cleaned = [m.strip().lower() for m in v if m.strip()]
        invalid = [m for m in cleaned if m not in ALLOWED_MODELS]
        if invalid:
            raise ValueError(f"Unsupported models: {invalid}")
        if not cleaned:
            raise ValueError("At least one model must be selected.")
        return cleaned

    @field_validator("metric")
    @classmethod
    def check_metric(cls, v: str) -> str:
        cleaned = v.strip().lower()
        if cleaned not in ALLOWED_METRICS:
            raise ValueError(
                f"Unsupported metric: {v}. Allowed metrics: {sorted(ALLOWED_METRICS)}"
            )
        return cleaned


class TrainStartResponse(BaseModel):
    """Response for POST /internal/train."""

    job_id: str
    ticker: str
    status: str


class TrainStatusResponse(BaseModel):
    """Response for GET /internal/train/{job_id}."""

    job_id: str
    ticker: str
    status: str
    created_at: str
    updated_at: str
    result: dict | None = None
    error: str | None = None
