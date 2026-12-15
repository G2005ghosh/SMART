"""Registers all internal ML service routes under /internal."""

from fastapi import APIRouter, Depends

from app.api.deps import verify_internal_token
from app.api.routes import forecast, health, prices, sentiment, training

internal_router = APIRouter(prefix="/internal")
internal_router.include_router(health.router, tags=["health"])

protected_router = APIRouter(dependencies=[Depends(verify_internal_token)])
protected_router.include_router(prices.router, tags=["prices"])
protected_router.include_router(sentiment.router, tags=["sentiment"])
protected_router.include_router(training.router, tags=["training"])
protected_router.include_router(forecast.router, tags=["forecast"])

internal_router.include_router(protected_router)
