"""Internal route for FinBERT sentiment classification."""

from fastapi import APIRouter, Depends, HTTPException

from app.api.deps import get_sentiment_service
from app.schemas.sentiment import SentimentRequest, SentimentResponse
from app.services.sentiment_service import SentimentService
from app.utils.validators import validate_ticker

router = APIRouter()


@router.post("/sentiment", response_model=SentimentResponse)
def analyze_sentiment(
    body: SentimentRequest,
    sentiment_service: SentimentService = Depends(get_sentiment_service),
) -> SentimentResponse:
    """Classify news articles using FinBERT and align daily sentiment with 1-day lag."""
    try:
        clean_ticker = validate_ticker(body.ticker)
        articles = [a.model_dump() for a in body.articles]
        payload = sentiment_service.analyze_articles(
            ticker=clean_ticker,
            articles=articles,
            trading_dates=body.trading_dates,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return SentimentResponse(**payload)
