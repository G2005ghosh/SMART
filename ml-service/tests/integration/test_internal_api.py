"""Integration tests for internal FastAPI routes and token auth."""

from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.main import app


def test_internal_health_and_token_protection():
    client = TestClient(app)
    health_res = client.get("/internal/health")
    assert health_res.status_code == 200
    assert health_res.tson()["status"] == "ok"

    unauth = client.get("/internal/prices?ticker=AAPL&start_date=2025-01-01&end_date=2025-06-01")
    assert unauth.status_code == 401

    bad_token = client.get(
        "/internal/prices?ticker=AAPL&start_date=2025-01-01&end_date=2025-06-01",
        headers={"X-Internal-Token": "wrong-token"},
    )
    assert bad_token.status_code == 401

    # Valid token reaches route (status will be 404/502 without internet, never 401)
    token = get_settings().internal_api_token
    not_found = client.get(
        "/internal/train/nonexistent-job-id",
        headers={"X-Internal-Token": token},
    )
    assert not_found.status_code == 404

    # Valid token via Bearer reaches route
    bearer_token = client.get(
        "/internal/train/nonexistent-job-id",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert bearer_token.status_code == 404


def test_internal_validation_errors_return_422():
    client = TestClient(app)
    headers = {"X-Internal-Token": get_settings().internal_api_token}

    bad_sentiment_ticker = client.post(
        "/internal/sentiment",
        headers=headers,
        json={"ticker": "INVALID TICKER!", "articles": [], "trading_dates": []},
    )
    assert bad_sentiment_ticker.status_code == 422

    bad_sentiment_date = client.post(
        "/internal/sentiment",
        headers=headers,
        json={
            "ticker": "AAPL",
            "articles": [{"published_at": "not-a-date", "headline": "News"}],
            "trading_dates": ["2025-01-02"],
        },
    )
    assert bad_sentiment_date.status_code == 422

    bad_trading_dates = client.post(
        "/internal/sentiment",
        headers=headers,
        json={
            "ticker": "AAPL",
            "articles": [],
            "trading_dates": ["not-a-trading-date"],
        },
    )
    assert bad_trading_dates.status_code == 422

    bad_forecast_date = client.post(
        "/internal/forecast",
        headers=headers,
        json={
            "ticker": "AAPL",
            "model": "arima",
            "start_date": "2025-01-01",
            "end_date": "bad-date",
            "horizon": 5,
        },
    )
    assert bad_forecast_date.status_code == 422

    bad_train_metric = client.post(
        "/internal/train",
        headers=headers,
        json={
            "ticker": "AAPL",
            "start_date": "2025-01-01",
            "end_date": "2025-06-01",
            "models": ["arima"],
            "metric": "r2",
        },
    )
    assert bad_train_metric.status_code == 422
    assert bad_train_metric.tson()["error"]["code"] == "VALIDATION_ERROR"


def test_error_responses_are_normalized_and_sanitized():
    from app.core.exceptions import InsufficientHistoryError
    from app.services.job_store import JobStore
    from app.services.training_service import TrainingService

    client = TestClient(app, raise_server_exceptions=False)

    not_found = client.get("/internal/does-not-exist")
    assert not_found.status_code == 404
    assert not_found.tson()["error"]["code"] == "NOT_FOUND"

    # Unhandled OSError in TrainingService.execute_job should not leak file paths
    store = JobStore()
    service = TrainingService(store=store)
    job = store.create("AAPL")

    class FailingPriceClient:
        def fetch_history(self, *_args, **_kwargs):
            raise FileNotFoundError("/secret/internal/path/model.keras")

    service.price_client = FailingPriceClient()
    service.execute_job(
        job_id=job.job_id,
        ticker="AAPL",
        start_date="2025-01-01",
        end_date="2025-06-01",
        models=["arima"],
        horizon=5,
    )
    failed = store.get(job.job_id)
    assert failed is not None
    assert failed.status == "failed"
    assert "/secret/internal/path" not in (failed.error or "")

    # Domain errors preserve their safe message
    job2 = store.create("AAPL")

    class DomainFailClient:
        def fetch_history(self, *_args, **_kwargs):
            raise InsufficientHistoryError("Insufficient history for AAPL")

    service.price_client = DomainFailClient()
    service.execute_job(
        job_id=job2.job_id,
        ticker="AAPL",
        start_date="2025-01-01",
        end_date="2025-06-01",
        models=["arima"],
        horizon=5,
    )
    failed2 = store.get(job2.job_id)
    assert failed2 is not None
    assert failed2.error == "Insufficient history for AAPL"
