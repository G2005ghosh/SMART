"""yfinance market data client with retries and explicit error handling."""

import time

import pandas as pd

from app.core.exceptions import DataUnavailableError, TickerNotFoundError


class YFinanceClient:
    """Downloads OHLCV history and ticker metadata from Yahoo Finance."""

    def __init__(self, max_retries: int = 2, backoff_seconds: float = 1.0) -> None:
        self.max_retries = max_retries
        self.backoff_seconds = backoff_seconds

    def fetch_history(self, ticker: str, start_date: str, end_date: str) -> pd.DataFrame:
        """Download daily OHLCV + Adj Close for `ticker` between start_date and end_date."""
        try:
            import yfinance as yf
        except ImportError as exc:
            raise DataUnavailableError("yfinance package is not installed.") from exc

        last_exc: Exception | None = None
        for attempt in range(self.max_retries + 1):
            try:
                df = yf.download(
                    ticker,
                    start=start_date,
                    end=end_date,
                    interval="1d",
                    auto_adjust=False,
                    progress=False,
                    threads=False,
                )
                if df is not None and not df.empty:
                    if isinstance(df.columns, pd.MultiIndex):
                        df.columns = [col[0] for col in df.columns]
                    df = df.reset_index()
                    date_col = "Date" if "Date" in df.columns else df.columns[0]
                    df = df.rename(columns={date_col: "date"})
                    return df
                raise TickerNotFoundError(
                    f"No market data returned for '{ticker}' in range {start_date}..{end_date}."
                )
            except TickerNotFoundError:
                raise
            except Exception as exc:
                last_exc = exc
                if attempt < self.max_retries:
                    time.sleep(self.backoff_seconds * (attempt + 1))

        raise DataUnavailableError(
            f"Yahoo Finance unreachable for '{ticker}': {last_exc}"
        ) from last_exc

    def search_tickers(self, query: str, limit: int = 8) -> list[dict]:
        """Search Yahoo Finance for matching tickers by symbol or company name."""
        try:
            import yfinance as yf
        except ImportError as exc:
            raise DataUnavailableError("yfinance package is not installed.") from exc

        try:
            search = yf.Search(query, max_results=limit)
            quotes = getattr(search, "quotes", []) or []
            results: list[dict] = []
            for item in quotes[:limit]:
                symbol = item.get("symbol")
                if not symbol:
                    continue
                results.append(
                    {
                        "symbol": str(symbol),
                        "name": str(item.get("shortname") or item.get("longname") or symbol),
                        "exchange": str(item.get("exchange") or ""),
                        "type": str(item.get("quoteType") or "EQUITY"),
                    }
                )
            return results
        except Exception as exc:
            raise DataUnavailableError(f"Ticker search failed: {exc}") from exc
