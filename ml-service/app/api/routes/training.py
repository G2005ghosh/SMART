"""Internal routes for background model training and job status polling."""

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException

from app.api.deps import get_training_service
from app.schemas.training import TrainRequest, TrainStartResponse, TrainStatusResponse
from app.services.training_service import TrainingService
from app.utils.validators import validate_date_range

router = APIRouter()


@router.post("/train", response_model=TrainStartResponse, status_code=202)
def start_training(
    body: TrainRequest,
    background_tasks: BackgroundTasks,
    training_service: TrainingService = Depends(get_training_service),
) -> TrainStartResponse:
    """Queue a background model training and evaluation job."""
    try:
        validate_date_range(body.start_date, body.end_date)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    prices_list = [p.model_dump() for p in body.prices] if body.prices else None
    articles_list = [a.model_dump() for a in body.articles] if body.articles else None

    job_id = training_service.start_job(
        ticker=body.ticker,
        start_date=body.start_date.isoformat(),
        end_date=body.end_date.isoformat(),
        models=body.models,
        horizon=body.horizon,
        articles=articles_list,
        prices=prices_list,
        metric=body.metric,
    )
    background_tasks.add_task(
        training_service.execute_job,
        job_id,
        body.ticker,
        body.start_date.isoformat(),
        body.end_date.isoformat(),
        body.models,
        body.horizon,
        articles_list,
        prices_list,
        body.metric,
    )
    return TrainStartResponse(job_id=job_id, ticker=body.ticker, status="queued")


@router.get("/train/{job_id}", response_model=TrainStatusResponse)
def get_training_status(
    job_id: str,
    training_service: TrainingService = Depends(get_training_service),
) -> TrainStatusResponse:
    """Return status and results for a training job."""
    record = training_service.store.get(job_id)
    if record is None:
        raise HTTPException(status_code=404, detail=f"Training job '{job_id}' not found.")
    return TrainStatusResponse(
        job_id=record.job_id,
        ticker=record.ticker,
        status=record.status,
        created_at=record.created_at,
        updated_at=record.updated_at,
        result=record.result,
        error=record.error,
    )
