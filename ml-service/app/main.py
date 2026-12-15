"""FastAPI entrypoint for the SMART internal ML service."""

from fastapi import FastAPI

from app.api.router import internal_router
from app.core.config import get_settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import setup_logging


def create_app() -> FastAPI:
    """Build and configure the FastAPI application."""
    settings = get_settings()
    setup_logging(log_level=settings.log_level, logs_dir=settings.logs_dir)

    app = FastAPI(
        title="SMART ML Service",
        version=settings.model_version,
        docs_url="/internal/docs" if settings.app_env == "development" else None,
        redoc_url=None,
    )
    register_exception_handlers(app)
    app.include_router(internal_router)
    return app


app = create_app()
