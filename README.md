# Veltory — AI Inventory and Sales Forecasting System

## Project Title

**AI Inventory and Sales Forecasting System (Veltory)**

> Intelligent Inventory. Smarter Business.

## Team Information

- **Team Name:** CSE4104-7B-T05
- **Section:** 7B
- **Team Leader:** Nishan Sami (11230321272)

| Name | ID |
|---|---|
| Fahima Sultana Sakiya | 11230321254 |
| Avishek Banerjee Joy | 11230321263 |
| Nishan Sami | 11230321272 |
| Sathi Bayragi | 11230321303 |

## Live Demo

- **Web app:** https://veltory.vercel.app
- **API:** https://veltory-api.onrender.com/api
- **Health check:** https://veltory-api.onrender.com/api/health
- **Demo login:** `admin@veltory.app` / `Admin@123`

## Features

- Role-based authentication with Owner/Admin and Staff roles
- Product, category, supplier and branch management
- POS sales, purchase recording, PDF invoices and stock movements
- Expiry tracking with automatic discount suggestions
- Demand forecasting for the next 7 to 30 days
- Stock-out risk and reorder recommendations
- AI assistant for questions and explanations (chat + voice input)
- AI insights/action plan and weekly AI report
- Sales reports: best sellers, slow-moving/dead stock and margins
- Bilingual interface (English/Bangla), PWA support and light/dark theme

## AI Features

Veltory uses AI to turn live stock and sales data into practical shop
decisions. The implementation is documented in
[`ai/README.md`](ai/README.md), with prompt examples in
[`ai/prompt-examples.md`](ai/prompt-examples.md) and UI evidence in
[`screenshots/ai/`](screenshots/ai/).

### 1. AI Assistant (Chat + Voice)

- **UI:** `/assistant` (`frontend/src/pages/Assistant.jsx`)
- **Backend:** `POST /api/ai/chat` (`backend/src/routes/ai.js`,
  `backend/src/services/ai.js`)
- Answers questions about stock, expiry, margins, top sellers and dead stock.
- Uses the OpenAI API when `OPENAI_API_KEY` is configured; otherwise falls back
  to a deterministic rule-based engine (`source: "rules"`), so the demo works
  without an API key.
- Supports voice input via the browser Web Speech API.
- Suggested prompt chips on the Assistant page:
  - What should I reorder this week?
  - Which products expire soon?
  - What are my top sellers?
  - How much capital is stuck in dead stock?

### 2. Demand Forecasting

- **Service:** `ai/forecasting-service/` (FastAPI)
  - `GET /health`
  - `POST /forecast`
- Uses Holt-Winters exponential smoothing (`statsmodels`) with a seasonal
  moving-average fallback.
- **Backend endpoint:** `GET /api/ai/forecast/:productId?horizon=14`
  (`backend/src/services/forecast.js`).
- Calls the Python service when `FORECAST_SERVICE_URL` is reachable and falls
  back to a local Node forecast model otherwise.

### 3. AI Insights / Action Plan

- **Endpoint:** `GET /api/ai/insights`
- **UI:** Dashboard action plan (`frontend/src/pages/Dashboard.jsx`)
- Generates prioritised actions: reorder low-stock products, discount
  near-expiry batches, clear dead stock and promote high-margin products.

### 4. Weekly AI Report

- **UI:** `frontend/src/pages/Reports.jsx`
- **Backend:** `backend/src/services/report.js`,
  `backend/src/routes/reports.js`, `backend/src/routes/jobs.js`
- Endpoints:
  - `GET /api/reports/weekly`
  - `POST /api/reports/weekly`
  - `POST /api/jobs/weekly-report` (requires `x-job-secret` header)
- Builds the weekly summary (orders, revenue, growth) and an AI narrative.

### 5. Prompt Examples

See [`ai/prompt-examples.md`](ai/prompt-examples.md) for request/response
examples and the four suggested prompts shown in the Assistant UI.
The screenshot of the live prompt chips is
[`screenshots/ai/05-prompt-examples.png`](screenshots/ai/05-prompt-examples.png).

### AI Endpoints Summary

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/ai/chat` | AI assistant chat (OpenAI or rule-based fallback) |
| `GET` | `/api/ai/insights` | Expiry, low-stock, dead-stock and margin insights |
| `GET` | `/api/ai/forecast/:productId?horizon=14` | Product demand forecast |
| `GET` | `/api/reports/weekly` | Get latest weekly AI report |
| `POST` | `/api/reports/weekly` | Generate weekly AI report |
| `POST` | `/api/jobs/weekly-report` | Scheduled weekly report job |

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js, Tailwind CSS, Recharts |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| Forecasting | Python (FastAPI, pandas, numpy, statsmodels Holt-Winters / seasonal moving average) |
| AI | OpenAI API (optional), rule-based fallback |
| Tools | GitHub, Postman, Draw.io, Vercel / Render |

**Stack:** PERN (PostgreSQL, Express, React, Node) + Python + OpenAI API

## System Architecture

```text
React Frontend  ->  Node.js / Express API  ->  PostgreSQL
                          |
                          +->  Python Forecasting Service (ai/forecasting-service)
                          +->  OpenAI API (optional; rule-based fallback available)
```

**Workflow:** Sales data -> Forecast model -> Risk and reorder calculation ->
AI explanation -> Dashboard / Assistant / Reports

## Recommended Repository Structure

```text
frontend/                        React + Vite frontend
backend/                         Node.js / Express REST API
database/                        PostgreSQL schema, seed data and migrations
documentation/                   Backend progress report (PDF)
ai/                              AI documentation and Python forecasting service
  README.md                      AI setup, files and endpoint details
  prompt-examples.md             Prompt examples and response shape
  forecasting-service/           FastAPI forecast service
screenshots/                     Application and documentation screenshots
  ai/                            AI feature screenshots and requirement mapping
docs/                            Diagrams and planning/design documents
postman/                         Postman API collection
README.md                        Project overview and setup guide
.env.example
.gitignore
```

### Folder Overview

| Folder | Purpose |
|---|---|
| `frontend/` | React.js user interface: dashboard, POS, inventory, reports, AI assistant |
| `backend/` | Express REST API: authentication, CRUD, stock logic, reports, AI routes |
| `database/` | PostgreSQL schema, seed data and migrations |
| `documentation/` | Project documentation and reports |
| `ai/` | AI documentation, prompt examples and Python forecasting service |
| `screenshots/` | Application screenshots; `screenshots/ai/` covers AI features |
| `docs/` | Diagrams and planning/design documents |

## Local Setup

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL
- Python 3.10+ (for the forecasting service)

### 1. Backend

```powershell
cd backend
npm install
copy .env.example .env
# Set DATABASE_URL, JWT_SECRET, JOB_SECRET, CLIENT_URL and FORECAST_SERVICE_URL in backend/.env
npm run db:setup
npm run dev
```

The API runs at http://localhost:4000/api.

### 2. Frontend

```powershell
cd frontend
npm install
npm run dev
```

The frontend runs at http://localhost:5173. Set `VITE_API_URL` in
`frontend/.env` to `http://localhost:4000/api` for local development.

### 3. AI Forecasting Service (optional)

```powershell
cd ai/forecasting-service
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Backend `.env` additions for AI:

```env
FORECAST_SERVICE_URL=http://localhost:8000
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
JOB_SECRET=dev-job-secret
```

Without `OPENAI_API_KEY`, the AI assistant uses the built-in rule-based
fallback. Without the Python service running, forecasting falls back to the
local Node implementation.

## API and Documentation References

- AI documentation: `ai/README.md`
- AI prompt examples: `ai/prompt-examples.md`
- AI feature screenshots: `screenshots/ai/`
- Postman collection: `postman/CSE4104-7B-T05_APICollection.json`
- ER diagram (draw.io): `docs/diagrams/CSE4104-7B-T05_DatabaseDesign.drawio`
- Database schema and demo seed: `database/schema.sql`, `database/seed.sql`
- Weekly development plan: `docs/planning/DEVELOPMENT_PLAN.md`
- Backend progress report: `documentation/CSE4104-7B-T05_BackendProgress.pdf`

## About the Project

The AI Inventory and Sales Forecasting System is a web app that helps small
shops manage stock and sales more smartly. Many shops either overstock, which
raises storage costs and causes wastage, or run out of popular items and lose
customers. Our system uses AI to study past sales, predict future demand, track
stock levels and suggest how much to reorder. It is made for shop owners and
staff of grocery stores, pharmacies and small wholesalers, where owners use the
dashboard for buying decisions and staff handle daily sales and stock entry.

Unlike traditional systems that only record current stock and past sales,
Veltory combines inventory management, AI sales forecasting, low-stock alerts,
smart reorder advice and a conversational AI assistant in one simple platform.
