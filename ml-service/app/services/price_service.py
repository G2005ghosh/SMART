"""Service for fetching, cleaning, and enriching stock price history."""

import pandas as pd

from app.integrations.yfinance_client import YFinanceClient
from app.ml.preprocessing.cleaning import clean_ohlcv
from app.ml.preprocessing.features import add_technical_indicators


class PriceService:
    """Orchestrates price retrieval and preprocessing."""

    def __init__(self, client: YFinanceClient | None = None) -> None:
        self.client = client or YFinanceClient()

    def get_cleaned_history(self, ticker: str, start_date: str, end_date: str) -> dict:
        """Fetch raw OHLCV, clean it, compute indicators, and return JSON-serializable records."""
        raw_df = self.client.fetch_history(ticker, start_date, end_date)
        cleaned_df, report = clean_ohlcv(raw_df)
        enriched_df = add_technical_indicators(cleaned_df)

        records: list[dict] = []
        for row in enriched_df.to_dict(orient="records"):
            records.append(
                {
                    "date": str(row["date"]),
                    "open": float(row["open"]),
                    "high": float(row["high"]),
                    "low": float(row["low"]),
                    "close": float(row["close"]),
                    "adj_close": float(row["adj_close"]),
                    "volume": float(row["volume"]),
                    "log_return": None if pd.isna(row["log_return"]) else float(row["log_return"]),
                    "sma_20": None if pd.isna(row["sma_20"]) else float(row["sma_20"]),
                    "sma_50": None if pd.isna(row["sma_50"]) else float(row["sma_50"]),
                    "rsi_14": None if pd.isna(row["rsi_14"]) else float(row["rsi_14"]),
                    "volatility_20": (
                        None if pd.isna(row["volatility_20"]) else float(row["volatility_20"])
                    ),
                }
            )

        return {
            "ticker": ticker.upper(),
            "start_date": start_date,
            "end_date": end_date,
            "cleaning_report": {
                "initial_rows": report.initial_rows,
                "final_rows": report.final_rows,
                "duplicates_removed": report.duplicates_removed,
                "invalid_rows_removed": report.invalid_rows_removed,
                "missing_values_filled": report.missing_values_filled,
            },
            "prices": records,
        }

    def search_tickers(self, query: str, limit: int = 8) -> list[dict]:
        """Search tickers via yfinance."""
        return self.client.search_tickers(query, limit=limit)
