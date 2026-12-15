"""Pre-train models for chosen tickers for fast local demo."""

import argparse
import sys
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.integrations.yfinance_client import YFinanceClient  # noqa: E402
from app.ml.pipelines.training_pipeline import run_training_pipeline  # noqa: E402


def main() -> None:
    parser = argparse.ArgumentParser(description="Pre-train SMART models for demo tickers.")
    parser.add_argument("--tickers", nargs="+", default=["AAPL", "RELIANCE.NS"])
    parser.add_argument("--days", type=int, default=730)
    parser.add_argument("--horizon", type=int, default=7)
    args = parser.parse_args()

    end = date.today()
    start = end - timedelta(days=args.days)
    client = YFinanceClient()

    for ticker in args.tickers:
        print(f"Training models for {ticker}...")
        df = client.fetch_history(ticker, start.isoformat(), end.isoformat())
        res = run_training_pipeline(
            ticker=ticker,
            price_df=df,
            models=["lstm", "gru", "arima"],
            horizon=args.horizon,
        )
        best = res["selection"]["best_model"]
        beats = res["selection"]["beats_baseline"]
        print(f"  Best model: {best} (beats baseline: {beats})")


if __name__ == "__main__":
    main()
