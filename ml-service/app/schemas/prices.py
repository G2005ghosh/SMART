"""Pydantic schemas for price history and ticker search."""

from pydantic import BaseModel, Field


class PriceBar(BaseModel):
    """Single cleaned OHLCV bar with technical indicators."""

    date: str
    open: float
    high: float
    low: float
    close: float
    adj_close: float
    volume: float
    log_return: float | None = None
    sma_20: float | None = None
    sma_50: float | None = None
    rsi_14: float | None = None
    volatility_20: float | None = None


class CleaningReportSchema(BaseModel):
    """Cleaning summary counts."""

    initial_rows: int
    final_rows: int
    duplicates_removed: int
    invalid_rows_removed: int
    missing_values_filled: int


class PricesResponse(BaseModel):
    """Response for GET /internal/prices."""

    ticker: str
    start_date: str
    end_date: str
    cleaning_report: CleaningReportSchema
    prices: list[PriceBar]


class TickerSearchResult(BaseModel):
    """Single ticker search hit."""

    symbol: str
    name: str
    exchange: str = ""
    type: str = "EQUITY"


class TickerSearchResponse(BaseModel):
    """Response for GET /internal/prices/search."""

    query: str
    results: list[TickerSearchResult] = Field(default_factory=list)
