# Veltory AI Implementation

This document describes the AI features added to the project (demand forecasting, AI assistant, and weekly AI reports).

## Files

| Path | Purpose |
|---|---|
| `ai/forecasting-service/app/main.py` | FastAPI service: `GET /health`, `POST /forecast` |
| `ai/forecasting-service/app/forecast.py` | Demand forecasting model: Holt-Winters (statsmodels) with a seasonal moving-average fallback |
| `ai/forecasting-service/requirements.txt` | Python dependencies (fastapi, uvicorn, pandas, numpy, statsmodels, pydantic) |
| `ai/forecasting-service/package.json` | npm scripts (`dev`, `start`, `install:deps`) |
| `backend/src/routes/ai.js` | AI API routes: `POST /api/ai/chat`, `GET /api/ai/insights`, `GET /api/ai/forecast/:productId` |
| `backend/src/services/ai.js` | AI chat service: OpenAI (optional) with rule-based fallback, weekly AI narrative |
| `backend/src/services/forecast.js` | Calls the Python forecast service with a Node fallback forecast |
| `backend/src/services/report.js` | Weekly report builder (with AI narrative) |
| `backend/src/services/snapshot.js` | Company snapshot/context builder for AI |
| `backend/src/routes/jobs.js` | Weekly AI report cron job (`POST /api/jobs/weekly-report`) |
| `backend/src/routes/reports.js` | Reports API (weekly report endpoints) |
| `frontend/src/pages/Assistant.jsx` | AI chatbot + voice input UI |
| `frontend/src/pages/Dashboard.jsx` | AI insights panel on the dashboard |
| `frontend/src/pages/Reports.jsx` | Weekly AI report/narrative UI |
| `frontend/src/components/Charts.jsx` | `ForecastChart` and other charts |

> Secrets are not committed. Use `.env` files as shown below.

## Run the Python forecasting service

```powershell
cd ai/forecasting-service
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

or with npm scripts:

```powershell
cd ai/forecasting-service
npm run install:deps
npm run dev
```

Test it:

- `GET http://localhost:8000/health` -> `{"ok":true,"service":"veltory-forecast","model":"holt-winters"}`
- `POST http://localhost:8000/forecast`

```json
{
  "series": [
    { "date": "2026-11-01", "value": 12 },
    { "date": "2026-11-02", "value": 14 }
  ],
  "horizon": 14
}
```

## Backend `.env`

Add these to `backend/.env`:

```env
FORECAST_SERVICE_URL=http://localhost:8000

# Optional - without a key the rule-based fallback is used
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini

# Required for the weekly report cron job
JOB_SECRET=dev-job-secret
```

## AI endpoints (backend)

- `POST /api/ai/chat` - AI chatbot (OpenAI or rule-based fallback)
- `GET /api/ai/insights` - expiry discount and stock insights
- `GET /api/ai/forecast/:productId?horizon=14` - product demand forecast (Python service with Node fallback)
- `POST /api/jobs/weekly-report` - weekly AI report email job (`x-job-secret` header)
- `GET /api/reports/weekly`, `POST /api/reports/weekly` - weekly report
