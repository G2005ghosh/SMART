# SMART Viva Q&A Reference

| Question | Answer |
|---|---|
| **Why use a 3-tier architecture (React + Express/MongoDB + FastAPI)?** | Express + MongoDB handle public REST APIs, caching, rate limiting, and job tracking in JavaScript, while Python FastAPI isolates TensorFlow, statsmodels, yfinance, and FinBERT where mature ML libraries live. |
| **Why train LSTM/GRU on log returns instead of raw prices?** | Raw prices are non-stationary; training on raw prices causes models to copy yesterday's price. Log returns stabilize variance and test genuine directional skill. |
| **How is data leakage prevented?** | Strict 70/15/15 chronological split without shuffling; scalers, ADF differencing, and ARIMA orders are fitted on train only; news sentiment is shifted after-close and lagged 1 trading day. |
| **Why include a Naive Baseline?** | To verify whether any ML/statistical model actually outperforms "tomorrow equals today". If none does, the dashboard reports that honestly. |
| **How is MAPE made safe against zeros?** | Any row where actual price is `0` is excluded before computing MAPE, and the excluded row count is returned to the UI. |
| **Why does ARIMAX sometimes use a shorter window?** | Free news APIs (Finnhub/NewsAPI) provide limited historical depth (~30 days), so ARIMAX is evaluated on the overlap window where lagged sentiment exists. |
