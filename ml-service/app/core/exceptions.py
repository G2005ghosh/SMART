"""Custom domain exceptions and FastAPI error response handlers."""

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

logger = logging.getLogger("smart.ml")


class SmartMLBaseError(Exception):
    """Base exception for SMART ML service."""

    status_code: int = 500
    error_code: str = "INTERNAL_ERROR"

    def __init__(self, message: str, status_code: int | None = None, error_code: str | None = None):
        super().__init__(message)
        self.message = message
        if status_code is not None:
            self.status_code = status_code
        if error_code is not None:
            self.error_code = error_code


class DataUnavailableError(SmartMLBaseError):
    """Raised when an external data provider fails or returns no data."""

    status_code = 502
    error_code = "DATA_UNAVAILABLE"


class TickerNotFoundError(SmartMLBaseError):
    """Raised when a ticker symbol cannot be resolved."""

    status_code = 404
    error_code = "TICKER_NOT_FOUND"


class InsufficientHistoryError(SmartMLBaseError):
    """Raised when historical rows are fewer than required for modelling."""

    status_code = 422
    error_code = "INSUFFICIENT_HISTORY"


class TrainingFailedError(SmartMLBaseError):
    """Raised when model training or evaluation fails."""

    status_code = 500
    error_code = "TRAINING_FAILED"


class UnauthorizedInternalCallError(SmartMLBaseError):
    """Raised when internal API token is missing or invalid."""

    status_code = 401
    error_code = "UNAUTHORIZED"


def register_exception_handlers(app: FastAPI) -> None:
    """Register structured JSON exception handlers on the FastAPI app."""

    @app.exception_handler(SmartMLBaseError)
    async def handle_smart_error(_request: Request, exc: SmartMLBaseError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "error": {
                    "code": exc.error_code,
                    "message": exc.message,
                }
            },
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(
        _request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        details = []
        for err in exc.errors():
            loc = ".".join(str(part) for part in err.get("loc", []))
            msg = err.get("msg", "Invalid value")
            details.append(f"{loc}: {msg}" if loc else msg)
        message = "; ".join(details) if details else "Request validation failed."
        return JSONResponse(
            status_code=422,
            content={
                "error": {
                    "code": "VALIDATION_ERROR",
                    "message": message,
                }
            },
        )

    @app.exception_handler(StarletteHTTPException)
    async def handle_http_exception(
        _request: Request, exc: StarletteHTTPException
    ) -> JSONResponse:
        if exc.status_code >= 500:
            code = "INTERNAL_ERROR"
            message = "An unexpected internal error occurred."
        else:
            code_map = {
                404: "NOT_FOUND",
                405: "METHOD_NOT_ALLOWED",
            }
            code = code_map.get(exc.status_code, "HTTP_ERROR")
            message = exc.detail if isinstance(exc.detail, str) else "Request failed."
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "error": {
                    "code": code,
                    "message": message,
                }
            },
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_error(_request: Request, _exc: Exception) -> JSONResponse:
        logger.exception("Unhandled exception in ML service")
        return JSONResponse(
            status_code=500,
            content={
                "error": {
                    "code": "INTERNAL_ERROR",
                    "message": "An unexpected internal error occurred.",
                }
            },
        )
