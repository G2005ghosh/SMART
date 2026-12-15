"""Verify real data access (yfinance + FinBERT) on a machine with internet."""

import argparse
import sys
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.integrations.yfinance_client import YFinanceClient  # noqa: E402
from app.ml.preprocessing.cleaning import clean_ohlcv  # noqa: E402


def main() -> None:
    parser = argparse.ArgumentParser(description="Verify real market data fetch for SMART.")
    parser.add_argument("--ticker", default="AAPL", help="Ticker symbol (e.g. AAPL, RELIANCE.NS)")
    parser.add_argument("--days", type=int, default=365, help="Lookback calendar days")
    args = parser.parse_args()

    end = date.today()
    start = end - timedelta(days=args.days)

    client = YFinanceClient()
    raw_df = client.fetch_history(args.ticker, start.isoformat(), end.isoformat())
    cleaned_df, report = clean_ohlcv(raw_df)

    print(f"Ticker: {args.ticker}")
    print(f"Raw rows: {report.initial_rows} | Cleaned rows: {report.final_rows}")
    print(f"Date range: {cleaned_df['date'].iloc[0]} -> {cleaned_df['date'].iloc[-1]}")
    print(
        f"Duplicates removed: {report.duplicates_removed}, "
        f"Invalid removed: {report.invalid_rows_removed}"
    )


if __name__ == "__main__":
    main()
