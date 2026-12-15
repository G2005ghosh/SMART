"""Internal health check route."""

from fastapi import APIRouter

from app.core.config import get_settings
from app.schemas.common import HealthResponse

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    """Return service liveness and version."""
    settings = get_settings()
    return HealthResponse(status="ok", service="ml-service", version=settings.model_version)
