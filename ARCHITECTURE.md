# SMART — Architecture & Design

## System Overview

SMART uses a layered three-tier architecture:

1. **Frontend (`frontend/`)**: React + Vite + Tailwind CSS + Recharts (plain JavaScript `.tsx`/`.ts`). Calls only the Express backend under `/api/v1`.
2. **Backend (`backend/`)**: Node.ts + Express + Mongoose (MongoDB). Validates all requests with `zod`, caches prices and news in MongoDB, tracks background training jobs, and calls the ML service using `INTERNAL_API_TOKEN`.
3. **ML Service (`ml-service/`)**: Python + FastAPI (internal only). Downloads prices via `yfinance`, runs FinBERT (`ProsusAI/finbert`) sentiment analysis, executes chronological preprocessing, trains LSTM, GRU, ARIMA, ARIMAX, and Naive Baseline on a shared test window, and saves trained models under `artifacts/models/`.

## Layering Rules

| Tier | Layer | May Use | Must Not |
|---|---|---|---|
| `backend` | `routes` → `controllers` | `services`, `validators` | Touch MongoDB or `ml-service` directly |
| `backend` | `services` | `models`, `integrations`, `mlClient.service.ts` | Contain Express `req`/`res` code |
| `backend` | `mlClient.service.ts` | `axios`, `config` | Be called from anywhere except `services` |
| `ml-service` | `api/routes` | `services`, `schemas` | Run models or call `yfinance` directly |
| `ml-service` | `services` | `ml`, `integrations` | Import from `api` |
| `ml-service` | `ml` | `core`, `utils` | Import from `api` or `services` |
| `frontend` | `pages` | `components`, `hooks`, `api`, `store` | Hold hardcoded data or call `fetch` directly |

## Key Quality & Anti-Leakage Guarantees

1. **Log Returns for Deep Learning**: LSTM and GRU are trained on scaled log returns (not raw prices) and converted back to price levels for evaluation/display, preventing the "tomorrow = today" copy shortcut.
2. **Strict Chronological Split**: 70% train / 15% validation / 15% test with zero shuffling. Scalers, ADF differencing order, and ARIMA order selection are fitted on the training set only.
3. **Lagged Daily Sentiment**: After-close news is shifted to the next trading day, and daily sentiment for day `t` is lagged by one trading day (`t - 1`) before entering ARIMAX. No-news days remain gaps (`NaN` / omitted) rather than invented scores.
4. **Shared Test Window & Walk-Forward Evaluation**: All four models and the Naive Baseline are evaluated on the exact same test dates using one-step-ahead walk-forward predictions. ARIMAX is also compared on the sentiment overlap window when news history is shorter than price history.
5. **Zero-Safe MAPE**: Rows where actual price is `0` are excluded from MAPE calculation and the excluded count is returned explicitly.
6. **Honest Reporting**: No fabricated or synthetic data ever reaches the dashboard. Test fixtures exist strictly under `ml-service/tests/fixtures/`.
