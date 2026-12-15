"""Background training service orchestrating data load, training, and job updates."""

import logging

import pandas as pd

from app.core.config import get_settings
from app.core.exceptions import SmartMLBaseError
from app.integrations.yfinance_client import YFinanceClient
from app.ml.pipelines.training_pipeline import run_training_pipeline
from app.services.job_store import JobStore, job_store

logger = logging.getLogger("smart.ml")


class TrainingService:
    """Executes model training jobs in the background."""

    def __init__(
        self,
        store: JobStore | None = None,
        price_client: YFinanceClient | None = None,
    ) -> None:
        self.store = store or job_store
        self.price_client = price_client or YFinanceClient()

    def start_job(
        self,
        ticker: str,
        start_date: str,
        end_date: str,
        models: list[str],
        horizon: int,
        articles: list[dict] | None = None,
        prices: list[dict] | None = None,
        metric: str = "rmse",
    ) -> str:
        """Register a new queued job and return its job_id."""
        record = self.store.create(ticker)
        return record.job_id

    def execute_job(
        self,
        job_id: str,
        ticker: str,
        start_date: str,
        end_date: str,
        models: list[str],
        horizon: int,
        articles: list[dict] | None = None,
        prices: list[dict] | None = None,
        metric: str = "rmse",
    ) -> None:
        """Run the training pipeline synchronously inside a background task."""
        self.store.update(job_id, status="running")
        try:
            if prices:
                price_df = pd.DataFrame(prices)
            else:
                price_df = self.price_client.fetch_history(ticker, start_date, end_date)

            result = run_training_pipeline(
                ticker=ticker.upper(),
                price_df=price_df,
                models=models,
                horizon=horizon,
                articles=articles,
                settings=get_settings(),
                metric_for_selection=metric,
            )
            self.store.update(job_id, status="completed", result=result)
            logger.info("Training job %s completed for %s", job_id, ticker)
        except SmartMLBaseError as exc:
            logger.warning("Training job %s failed for %s: %s", job_id, ticker, exc.message)
            self.store.update(job_id, status="failed", error=exc.message)
        except Exception:
            logger.exception("Training job %s failed for %s", job_id, ticker)
            self.store.update(
                job_id,
                status="failed",
                error="Model training failed due to an internal error.",
            )
