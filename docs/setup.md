# SMART Setup Guide

## Prerequisites

- **Python**: 3.12+ (for `ml-service/`)
- **Node.ts**: 22+ and npm (for `backend/` and `frontend/`)
- **MongoDB**: Local MongoDB 7/8 or Docker (`docker compose up mongo`)

## Environment Configuration

1. Copy `.env.example` to `.env` in the repository root:
   ```bash
   cp .env.example .env
   ```
2. Set `INTERNAL_API_TOKEN` to a random local secret string.
3. Add `FINNHUB_API_KEY` or `NEWSAPI_KEY` if you want to fetch live company news for FinBERT and ARIMAX.

## Installing Dependencies

```bash
cd ml-service && pip install -r requirements-dev.txt
cd ../backend && npm install
cd ../frontend && npm install
```

## Verifying Real Data Access

Run on a machine with internet access to Yahoo Finance and Hugging Face:

```bash
cd ml-service
python scripts/verify_data.py --ticker AAPL
```

## Running Locally

Start MongoDB, then start the three services:

1. ML Service: `cd ml-service && uvicorn app.main:app --host 0.0.0.0 --port 8000`
2. Backend API: `cd backend && npm run dev`
3. Frontend: `cd frontend && npm run dev`

Open `http://localhost:5173`.
