"""Technical indicators and log-return feature engineering."""

import numpy as np
import pandas as pd


def compute_log_returns(prices: pd.Series | np.ndarray) -> pd.Series:
    """Compute daily log returns: ln(P_t / P_{t-1})."""
    s = pd.Series(prices, dtype=float)
    return np.log(s / s.shift(1))


def compute_rsi(prices: pd.Series, window: int = 14) -> pd.Series:
    """Compute Relative Strength Index (RSI)."""
    delta = prices.diff()
    gain = delta.clip(lower=0.0).rolling(window=window, min_periods=window).mean()
    loss = (-delta.clip(upper=0.0)).rolling(window=window, min_periods=window).mean()
    rs = gain / loss.replace(0.0, np.nan)
    rsi = 100.0 - (100.0 / (1.0 + rs))
    return rsi.where(loss != 0.0, 100.0)


def add_technical_indicators(df: pd.DataFrame) -> pd.DataFrame:
    """Add log_return, sma_20, sma_50, rsi_14, and volatility_20 to cleaned OHLCV data."""
    out = df.copy()
    close = out["close"].astype(float)
    out["log_return"] = compute_log_returns(close)
    out["sma_20"] = close.rolling(window=20, min_periods=1).mean()
    out["sma_50"] = close.rolling(window=50, min_periods=1).mean()
    out["rsi_14"] = compute_rsi(close, window=14)
    out["volatility_20"] = out["log_return"].rolling(window=20, min_periods=2).std() * np.sqrt(252)
    return out
