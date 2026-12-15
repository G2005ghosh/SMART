"""Input validation helpers for tickers, date ranges, and horizons."""

import re
from datetime import date

TICKER_PATTERN = re.compile(r"^[A-Za-z0-9.\-^=]{1,20}$")
ALLOWED_MODELS = {"lstm", "gru", "arima", "arimax"}
ALLOWED_METRICS = {"mae", "rmse", "mape"}


def validate_ticker(ticker: str) -> str:
    """Validate and normalize a stock ticker symbol."""
    cleaned = ticker.strip().upper()
    if not TICKER_PATTERN.match(cleaned):
        raise ValueError(f"Invalid ticker symbol: {ticker}")
    return cleaned


def validate_date_range(start_date: date, end_date: date, max_years: int = 15) -> None:
    """Ensure start_date < end_date and range does not exceed max_years."""
    if start_date >= end_date:
        raise ValueError("start_date must be earlier than end_date")
    if (end_date - start_date).days > max_years * 365.25:
        raise ValueError(f"Date range cannot exceed {max_years} years")


def validate_horizon(horizon: int, min_days: int = 1, max_days: int = 60) -> int:
    """Ensure forecast horizon is within safe bounds."""
    if horizon < min_days or horizon > max_days:
        raise ValueError(f"horizon must be between {min_days} and {max_days}")
    return horizon
