"""Internal routes for cleaned historical prices and ticker search."""

from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query

from app.api.deps import get_price_service
from app.schemas.prices import PricesResponse, TickerSearchResponse
from app.services.price_service import PriceService
from app.utils.validators import validate_date_range, validate_ticker

router = APIRouter()


@router.get("/prices/search", response_model=TickerSearchResponse)
def search_tickers(
    q: str = Query(..., min_length=1, max_length=60),
    price_service: PriceService = Depends(get_price_service),
) -> TickerSearchResponse:
    """Search tickers via yfinance."""
    results = price_service.search_tickers(q.strip())
    return TickerSearchResponse(query=q.strip(), results=results)


@router.get("/prices", response_model=PricesResponse)
def get_prices(
    ticker: str = Query(..., min_length=1, max_length=20),
    start_date: date = Query(...),
    end_date: date = Query(...),
    price_service: PriceService = Depends(get_price_service),
) -> PricesResponse:
    """Fetch, clean, and return OHLCV + technical indicators."""
    try:
        clean_ticker = validate_ticker(ticker)
        validate_date_range(start_date, end_date)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    payload = price_service.get_cleaned_history(
        clean_ticker,
        start_date.isoformat(),
        end_date.isoformat(),
    )
    return PricesResponse(**payload)
