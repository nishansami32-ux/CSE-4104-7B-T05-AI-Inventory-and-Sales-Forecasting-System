## Project Title:
AI Inventory and Sales Forecasting System

## Team information:

Team name: CSE4104-7B-T05 

Section: 7B

Team Leader Name: Nishan Sami

Team Leader ID: 11230321272

## Member List: 
| Name | ID |
|------|----|
| Fahima Sultana Sakiya  | 11230321254 |
| Avishek Banerjee Joy | 11230321263 |
| Nishan Sami | 11230321272 |
| Sathi Bayragi | 11230321303 |

## Features:

- ≡ƒöÉ Authentication with Owner and Staff roles
- ≡ƒ¢Æ Product, category and supplier management
- ≡ƒÆ░ Sales and purchase recording with automatic stock updates
- ≡ƒôè Dashboard with sales charts and low-stock alerts
- ≡ƒôê Demand forecasting (next 7 to 30 days)
- ΓÜá∩╕Å Stock-out risk and reorder recommendations
- ≡ƒñû AI assistant for explanations and questions (OpenAI API)
- ≡ƒôæ Sales reports (best-selling and slow-moving products)

## ≡ƒ¢á∩╕Å Technology Stack

| Layer | Technology |
|-------|------------|
| Frontend | React.js, Tailwind CSS, Recharts |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| Forecasting | Python (pandas, Prophet / statsmodels) |
| AI | OpenAI API |
| Tools | GitHub, Postman, Draw.io, Vercel / Render |

**Stack:** PERN (PostgreSQL, Express, React, Node) + Python + OpenAI API

## ≡ƒÅù∩╕Å System Architecture

```
React Frontend  ->  Node.js / Express API  ->  PostgreSQL
                          |
                          +->  Python Forecasting Service
                          +->  OpenAI API (AI advice and chat)
```

**Workflow:** Sales data ΓåÆ Forecast model ΓåÆ Risk and reorder calculation ΓåÆ AI explanation ΓåÆ Dashboard

## ≡ƒôü Repository Structure

```
ai-inventory-forecasting/
Γö£ΓöÇΓöÇ README.md
Γö£ΓöÇΓöÇ .gitignore
Γö£ΓöÇΓöÇ .env.example
Γö£ΓöÇΓöÇ docker-compose.yml                
Γöé
Γö£ΓöÇΓöÇ docs/
Γöé   Γö£ΓöÇΓöÇ proposal/                     Project proposal
Γöé   Γö£ΓöÇΓöÇ srs/                          SRS document
Γöé   Γö£ΓöÇΓöÇ diagrams/                     Use case, ER, architecture diagrams
Γöé   Γö£ΓöÇΓöÇ api/                          API documentation / Postman collection
Γöé   Γö£ΓöÇΓöÇ team/                         Team information sheet, meeting notes
Γöé   ΓööΓöÇΓöÇ planning/                     Weekly plan and progress notes
Γöé
Γö£ΓöÇΓöÇ frontend/                         React.js application
Γöé   Γö£ΓöÇΓöÇ public/
Γöé   Γö£ΓöÇΓöÇ src/
Γöé   Γöé   Γö£ΓöÇΓöÇ assets/                   Images, icons
Γöé   Γöé   Γö£ΓöÇΓöÇ components/               Reusable UI (Navbar, Table, Chart, Card)
Γöé   Γöé   Γö£ΓöÇΓöÇ pages/                    Login, Dashboard, Products, Sales,
Γöé   Γöé   Γöé                             Purchases, Forecast, Reports, AIChat, Users
Γöé   Γöé   Γö£ΓöÇΓöÇ layouts/                  AuthLayout, MainLayout
Γöé   Γöé   Γö£ΓöÇΓöÇ routes/                   Route config and protected routes
Γöé   Γöé   Γö£ΓöÇΓöÇ context/                  Auth and app state
Γöé   Γöé   Γö£ΓöÇΓöÇ hooks/                    Custom hooks
Γöé   Γöé   Γö£ΓöÇΓöÇ services/                 API calls (axios) to the backend
Γöé   Γöé   Γö£ΓöÇΓöÇ utils/                    Helpers and formatters
Γöé   Γöé   Γö£ΓöÇΓöÇ App.jsx
Γöé   Γöé   ΓööΓöÇΓöÇ main.jsx
Γöé   Γö£ΓöÇΓöÇ package.json
Γöé   Γö£ΓöÇΓöÇ tailwind.config.js
Γöé   ΓööΓöÇΓöÇ .env.example
Γöé
Γö£ΓöÇΓöÇ backend/                          Node.js (Express) REST API
Γöé   Γö£ΓöÇΓöÇ src/
Γöé   Γöé   Γö£ΓöÇΓöÇ config/                   DB connection, environment settings
Γöé   Γöé   Γö£ΓöÇΓöÇ routes/                   auth, products, sales, purchases,
Γöé   Γöé   Γöé                             suppliers, forecast, reports, ai, users
Γöé   Γöé   Γö£ΓöÇΓöÇ controllers/              Request handling for each route
Γöé   Γöé   Γö£ΓöÇΓöÇ services/                 Business logic (stock, sales, reports)
Γöé   Γöé   Γöé   ΓööΓöÇΓöÇ ai/                   aiService.js, prompts/ (OpenAI calls)
Γöé   Γöé   Γö£ΓöÇΓöÇ models/                   Database queries / models
Γöé   Γöé   Γö£ΓöÇΓöÇ middleware/               JWT auth, role check, validation, errors
Γöé   Γöé   Γö£ΓöÇΓöÇ jobs/                     Scheduled nightly forecast job
Γöé   Γöé   Γö£ΓöÇΓöÇ utils/                    Logger, response helpers
Γöé   Γöé   Γö£ΓöÇΓöÇ app.js                    Express app setup
Γöé   Γöé   ΓööΓöÇΓöÇ server.js                 Server entry point
Γöé   Γö£ΓöÇΓöÇ tests/                        API and unit tests
Γöé   Γö£ΓöÇΓöÇ package.json
Γöé   ΓööΓöÇΓöÇ .env.example
Γöé
Γö£ΓöÇΓöÇ forecasting-service/              Python forecasting module
Γöé   Γö£ΓöÇΓöÇ app/
Γöé   Γöé   Γö£ΓöÇΓöÇ main.py                   FastAPI entry point
Γöé   Γöé   Γö£ΓöÇΓöÇ forecast.py               Moving average / Prophet models
Γöé   Γöé   Γö£ΓöÇΓöÇ risk.py                   Days of stock left, risk, reorder quantity
Γöé   Γöé   Γö£ΓöÇΓöÇ db.py                     Reads sales, saves forecasts
Γöé   Γöé   ΓööΓöÇΓöÇ config.py
Γöé   Γö£ΓöÇΓöÇ scripts/
Γöé   Γöé   ΓööΓöÇΓöÇ generate_demo_data.py     Creates synthetic sales data
Γöé   Γö£ΓöÇΓöÇ notebooks/                    Model experiments (optional)
Γöé   Γö£ΓöÇΓöÇ tests/
Γöé   Γö£ΓöÇΓöÇ requirements.txt
Γöé   ΓööΓöÇΓöÇ .env.example
Γöé
Γö£ΓöÇΓöÇ database/
Γöé   Γö£ΓöÇΓöÇ schema.sql                    All CREATE TABLE statements
Γöé   Γö£ΓöÇΓöÇ seed.sql                      Demo categories, products, suppliers
Γöé   Γö£ΓöÇΓöÇ migrations/                   Versioned schema changes
Γöé   ΓööΓöÇΓöÇ er-diagram.png
Γöé
ΓööΓöÇΓöÇ .github/
    Γö£ΓöÇΓöÇ workflows/ci.yml              Lint and tests on every push / PR
    ΓööΓöÇΓöÇ pull_request_template.md
```

### Folder Overview

| Folder | Purpose |
|--------|---------|
| `frontend/` | React.js user interface: dashboard, forms, charts, AI chat |
| `backend/` | Express REST API: authentication, CRUD, stock logic, reports, AI calls |
| `forecasting-service/` | Python service for demand forecasting and stock-out risk |
| `database/` | PostgreSQL schema, seed data and migrations |
| `docs/` | Proposal, SRS, diagrams, API docs and planning notes |
| `.github/` | CI workflow and pull request template |

### How the Parts Connect

```
React Frontend  ->  Node.js / Express API  ->  PostgreSQL
                          |
                          +->  Python Forecasting Service
                          +->  OpenAI API (AI advice and chat)
```
## ABOUT PROJECT :

The AI Inventory and Sales Forecasting System is a web app that helps small shops manage their stock and sales more smartly. Many shops either overstock, which raises storage costs and causes wastage, or run out of popular items and lose customers. Our system uses AI to study past sales, predict future demand, track stock levels, and suggest how much to reorder. It is made for shop owners and staff of grocery stores, pharmacies, and small wholesalers, where owners use the dashboard for buying decisions and staff handle daily sales and stock entry. Unlike traditional systems that only record current stock and past sales, AI can spot sales patterns and forecast what will be needed next. Tools like Zoho Inventory, inFlow, and Odoo manage stock well but are costly, complex, and weak at demand prediction for tiny shops, while Oracle Supply Chain Planning is too expensive for them. Our project combines inventory management, AI sales forecasting, low stock alerts, and smart reorder advice in one simple platform.
