"""Pydantic schemas for FinBERT sentiment analysis."""

from datetime import datetime

from pydantic import BaseModel, Field, field_validator

from app.utils.dates import parse_iso_date
from app.utils.validators import validate_ticker


class ArticleInput(BaseModel):
    """Input news article for sentiment scoring."""

    id: str | None = None
    published_at: str
    headline: str
    description: str = ""

    @field_validator("published_at")
    @classmethod
    def check_published_at(cls, v: str) -> str:
        datetime.fromisoformat(v)
        return v


class SentimentRequest(BaseModel):
    """Request body for POST /internal/sentiment."""

    ticker: str
    articles: list[ArticleInput] = Field(default_factory=list)
    trading_dates: list[str] = Field(default_factory=list)

    @field_validator("ticker")
    @classmethod
    def check_ticker(cls, v: str) -> str:
        return validate_ticker(v)

    @field_validator("trading_dates")
    @classmethod
    def check_trading_dates(cls, v: list[str]) -> list[str]:
        for d in v:
            parse_iso_date(d)
        return v


class ScoredArticle(BaseModel):
    """Article with FinBERT probabilities."""

    id: str | None = None
    published_at: str
    headline: str
    label: str
    positive: float
    negative: float
    neutral: float
    net_score: float


class DailySentimentPoint(BaseModel):
    """Aggregated and lagged daily sentiment point."""

    date: str
    sentiment_raw: float | None = None
    sentiment_lag_1: float | None = None
    article_count: int


class SentimentResponse(BaseModel):
    """Response for POST /internal/sentiment."""

    ticker: str
    total_articles: int
    distribution: dict[str, int]
    articles: list[ScoredArticle]
    daily: list[DailySentimentPoint]
