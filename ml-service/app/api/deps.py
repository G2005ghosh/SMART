"""Shared FastAPI dependencies including internal token verification."""

from hmac import compare_digest

from fastapi import Depends, Header, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from app.core.config import Settings, get_settings
from app.core.exceptions import UnauthorizedInternalCallError
from app.services.price_service import PriceService
from app.services.sentiment_service import SentimentService
from app.services.training_service import TrainingService

security = HTTPBearer(auto_error=False)

def verify_internal_token(
    credentials: HTTPAuthorizationCredentials | None = Depends(security),
    x_internal_token: str | None = Header(default=None, alias="X-Internal-Token"),
    settings: Settings = Depends(get_settings),
) -> None:
    """Verify that the request comes from the backend via X-Internal-Token or Bearer token."""
    expected = settings.internal_api_token
    token = x_internal_token
    if not token and credentials and credentials.scheme.lower() == "bearer":
        token = credentials.credentials

    if not token or not compare_digest(token, expected):
        raise UnauthorizedInternalCallError("Invalid or missing internal API token.")


def get_price_service() -> PriceService:
    """Provide PriceService instance."""
    return PriceService()


def get_sentiment_service() -> SentimentService:
    """Provide SentimentService instance."""
    return SentimentService()


def get_training_service() -> TrainingService:
    """Provide TrainingService instance."""
    return TrainingService()
