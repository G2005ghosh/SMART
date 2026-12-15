"""Internal route for forecasting from saved model artifacts."""

from fastapi import APIRouter, Depends

from app.api.deps import get_price_service
from app.ml.pipelines.forecast_pipeline import run_forecast_pipeline
from app.schemas.forecast import ForecastRequest, ForecastResponse
from app.services.price_service import PriceService

router = APIRouter()


@router.post("/forecast", response_model=ForecastResponse)
def generate_forecast(
    body: ForecastRequest,
    price_service: PriceService = Depends(get_price_service),
) -> ForecastResponse:
    """Produce a future forecast from a saved model artifact."""
    recent_df = None
    start_iso = body.start_date.isoformat()
    end_iso = body.end_date.isoformat()
    if body.model in {"lstm", "gru"}:
        history = price_service.get_cleaned_history(body.ticker, start_iso, end_iso)
        import pandas as pd

        recent_df = pd.DataFrame(history["prices"])

    result = run_forecast_pipeline(
        ticker=body.ticker,
        model_name=body.model,
        start_date=start_iso,
        end_date=end_iso,
        horizon=body.horizon,
        recent_prices=recent_df,
    )
    return ForecastResponse(**result)
