# SMART API Reference

## Public REST API (`backend/`, prefix `/api/v1`)

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/v1/health` | Liveness, MongoDB status, ML service status |
| `GET` | `/api/v1/stocks/search?q=` | Search tickers by symbol or company name |
| `GET` | `/api/v1/stocks/:ticker/history?start=&end=` | Cleaned OHLCV + SMA(20), SMA(50), RSI(14), Volatility(20) |
| `GET` | `/api/v1/stocks/:ticker/summary` | Latest close, daily change, 52-week range, indicators |
| `GET` | `/api/v1/sentiment/:ticker` | News articles, FinBERT labels, distribution, daily trend |
| `POST` | `/api/v1/predict` | Start background training job (`ticker`, `startDate`, `endDate`, `horizon`, `models`, `metric`) |
| `GET` | `/api/v1/predict/:jobId` | Poll job status (`queued`, `running`, `completed`, `failed`) and results |
| `GET` | `/api/v1/compare/:ticker?metric=rmse` | MAE, RMSE, MAPE comparison table, naive baseline, best model |

All validation errors and upstream failures return structured JSON:
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable description"
  }
}
```

## Internal ML Service API (`ml-service/`, prefix `/internal`)

Protected by `X-Internal-Token` header matching `INTERNAL_API_TOKEN` (except `/internal/health`):

- `GET /internal/health`
- `GET /internal/prices/search?q=`
- `GET /internal/prices?ticker=&start_date=&end_date=`
- `POST /internal/sentiment`
- `POST /internal/train`
- `GET /internal/train/{job_id}`
- `POST /internal/forecast`
