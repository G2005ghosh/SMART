"""Pydantic schemas for forecasting from saved artifacts."""

from datetime import date

from pydantic import BaseModel, field_validator, model_validator

from app.utils.validators import (
    ALLOWED_MODELS,
    validate_date_range,
    validate_horizon,
    validate_ticker,
)


class ForecastRequest(BaseModel):
    """Request body for POST /internal/forecast."""

    ticker: str
    model: str
    start_date: date
    end_date: date
    horizon: int = 7

    @field_validator("ticker")
    @classmethod
    def check_ticker(cls, v: str) -> str:
        return validate_ticker(v)

    @field_validator("model")
    @classmethod
    def check_model(cls, v: str) -> str:
        m = v.strip().lower()
        if m not in ALLOWED_MODELS:
            raise ValueError(f"Unsupported model: {v}")
        return m

    @field_validator("horizon")
    @classmethod
    def check_horizon(cls, v: int) -> int:
        return validate_horizon(v)

    @model_validator(mode="after")
    def check_date_range(self) -> "ForecastRequest":
        validate_date_range(self.start_date, self.end_date)
        return self


class ForecastResponse(BaseModel):
    """Response for POST /internal/forecast."""

    ticker: str
    model: str
    horizon: int
    dates: list[str]
    predictions: list[float]
