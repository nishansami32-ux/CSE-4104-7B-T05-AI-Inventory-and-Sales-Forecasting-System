# Veltory

**AI inventory, POS and demand forecasting for shops, showrooms and small companies.**

Veltory is a complete, multi-tenant inventory operating system: products and expiry batches, barcode POS with PDF receipts, supplier purchasing, multi-branch transfers, profit and dead-stock analytics, an AI assistant that reads your live stock, and a weekly AI briefing. It is bilingual (English / à¦¬à¦¾à¦‚à¦²à¦¾), works in dark or light mode, and the POS keeps selling when the internet drops.

---

## 1. What is included

| Area | Implemented |
| --- | --- |
| Auth & tenancy | Company registration, email/password login, JWT sessions, optional Facebook login, admin/staff RBAC, per-company data isolation |
| Products | SKU, barcode, category, unit, cost/selling price, reorder level, expiry tracking, image URL, archive instead of delete |
| Stock | Per-branch batches with expiry, FIFO consumption by nearest expiry, stock in/out/recount, damaged and returned stock, full movement ledger |
| POS | Product grid, search, camera barcode/QR scan, cart, discount, tax, cash/card/bKash, PDF invoice, offline sale queue with idempotent sync |
| AI | Live-data assistant (OpenAI when configured, rule-based otherwise), voice input, weekly AI report, reorder suggestions, expiry discount suggestions, dead-stock detection, demand forecasting |
| Forecasting | Python FastAPI service using Holt-Winters (statsmodels), with a seasonal moving-average fallback inside Node |
| Suppliers | Directory, lead times, WhatsApp links, low-stock reorder suggestions, purchase orders, receiving adds stock and batches |
| Branches | Multiple branches, per-branch stock, stock transfers that preserve expiry dates, staff assignment |
| Reports | Dashboard KPIs, 30-day revenue chart, category mix, top products, profit margin by product, dead stock, expiring batches, CSV exports |
| Operations | Activity history, notification outbox, low-stock/expiry signals, weekly report job endpoint |
| Integrations | Per-company API keys + webhook URL so Shopify/WooCommerce/custom storefronts deduct stock automatically |
| UX | Blueprint-grid + grain design system, glass cards, 3D tilt, aurora motion, dark/light, English/Bangla, mobile-first responsive layout |
| PWA | Manifest, icons, service worker caching the app shell (API responses are never cached) |

> **Reorder automation** means automated suggestions and one-click purchase orders. Veltory does not silently place orders with suppliers; receiving a PO is an explicit action.

---

## 2. Architecture

```
â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
â”‚  React SPA  Â·  Vite + Tailwind + Recharts + lucide          â”‚
â”‚  POS Â· products Â· suppliers Â· branches Â· reports Â· AI chat  â”‚
â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¬â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
                            â”‚ REST + JWT
â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â–¼â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
â”‚  Express API  Â·  Node.js                                    â”‚
â”‚  auth Â· sales engine Â· stock/batches Â· reports Â· AI Â· jobs  â”‚
â”‚  PDFKit invoices Â· Nodemailer / Twilio Â· webhook intake     â”‚
â””â”€â”€â”€â”€â”€â”€â”€â”¬â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¬â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¬â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
        â”‚                   â”‚                   â”‚
â”Œâ”€â”€â”€â”€â”€â”€â”€â–¼â”€â”€â”€â”€â”€â”€â”€â”€â”  â”Œâ”€â”€â”€â”€â”€â”€â”€â–¼â”€â”€â”€â”€â”€â”€â”€â”€â”  â”Œâ”€â”€â”€â”€â”€â”€â”€â–¼â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
â”‚ PostgreSQL 16  â”‚  â”‚ Python FastAPI â”‚  â”‚ OpenAI (optional)  â”‚
â”‚ multi-tenant   â”‚  â”‚ Holt-Winters   â”‚  â”‚ chat + narratives  â”‚
â”‚ schema + seed  â”‚  â”‚ forecast       â”‚  â”‚                    â”‚
â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜  â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜  â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
```

Every table carries `company_id`; every API query is scoped to the JWT's company. Stock is tracked company-wide in `products.stock_qty` and per branch in `product_batches`. Sales consume batches FIFO by expiry date.

---

## 3. Folder map

```
Default Project/
â”œâ”€ frontend/                 React SPA (Vite)
â”‚  â”œâ”€ public/                logo.svg, favicon, manifest, service worker
â”‚  â””â”€ src/
â”‚     â”œâ”€ components/         Layout, charts, scanner, modal, cardsâ€¦
â”‚     â”œâ”€ context/            Auth, Theme, I18n providers
â”‚     â”œâ”€ i18n/               en.js, bn.js
â”‚     â”œâ”€ lib/                API client + offline queue, hooks, formatters
â”‚     â””â”€ pages/              Login, Register, Dashboard, Products, POS,
â”‚                            Suppliers, Branches, Reports, Assistant,
â”‚                            Activity, Settings
â”œâ”€ backend/                  Express API
â”‚  â”œâ”€ .env.example
â”‚  â””â”€ src/
â”‚     â”œâ”€ routes/             auth, company, products, sales, suppliers,
â”‚     â”‚                      branches, reports, ai, ops, integrations, jobs
â”‚     â”œâ”€ services/           sales engine, AI, forecast proxy, invoices,
â”‚     â”‚                      notifications, reports, snapshot, activity
â”‚     â”œâ”€ middleware/         JWT auth, RBAC, errors
â”‚     â””â”€ scripts/            setup-db.js
â”œâ”€ forecasting/              Python FastAPI service
â”‚  â”œâ”€ app.py                 /health, /forecast
â”‚  â”œâ”€ model.py               Holt-Winters + fallback
â”‚  â””â”€ requirements.txt
â”œâ”€ db/
â”‚  â”œâ”€ schema.sql             full PostgreSQL schema
â”‚  â””â”€ seed.sql               demo company, products, 70 days of sales
â”œâ”€ docker-compose.yml        Postgres 16 with auto schema + seed
â””â”€ package.json              root scripts
```

---

## 4. Quick start

### Prerequisites

- Node.js **18+** (tested on Node 26)
- PostgreSQL **14+** (or Docker)
- Python **3.10â€“3.13** *(optional â€” only for the Python forecasting service)*

### Windows PowerShell

```powershell
cd "C:\Users\HP\Documents\Default Project"

# 1. Install frontend + backend packages
npm.cmd run install:all

# 2. Create the backend env file (already present in this folder)
copy backend\.env.example backend\.env

# 3A. Fastest: start Postgres with Docker (schema + seed run automatically)
docker compose up -d

# 3B. Or use a local PostgreSQL install instead:
#     create role veltory with login password 'veltory';
#     create database veltory owner veltory;
npm.cmd run db:setup

# 3C. Postgres already installed but role/db not ready?
#     This helper asks for the postgres superuser password, creates the role/db,
#     fixes ownership + pgcrypto, then applies schema and seed:
.\setup-local-db.ps1

# 4. Start API + web app
npm.cmd run dev
```

Open **http://localhost:5173**.

**Open from other devices on the same Wi-Fi:** use the machine's LAN address instead, e.g. **http://192.168.1.6:5173**. Set `frontend/.env` â†’ `VITE_API_URL=http://192.168.1.6:4000/api` and `backend/.env` â†’ `CLIENT_URL=http://localhost:5173,http://192.168.1.6:5173`, then restart `npm run dev`. Windows Firewall must allow Node.js inbound. The camera scanner needs HTTPS or localhost; manual barcode entry works over LAN HTTP. For access from anywhere on the internet, deploy as described in Â§12 and share the Vercel URL.

> If `npm` fails with `npm.ps1 cannot be loaded because running scripts is disabled`, use `npm.cmd` (as above) or run once:
> `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass`

### macOS / Linux

```bash
npm run install:all
cp backend/.env.example backend/.env
docker compose up -d          # or create the DB manually
npm run db:setup
npm run dev
```

### Optional: Python forecasting service

```powershell
python -m venv forecasting\.venv
forecasting\.venv\Scripts\Activate.ps1
python -m pip install -r forecasting\requirements.txt
npm.cmd run dev:all
```

macOS/Linux:

```bash
python3 -m venv forecasting/.venv
source forecasting/.venv/bin/activate
pip install -r forecasting/requirements.txt
npm run dev:all
```

The API calls `http://localhost:8000/forecast`. If the service is down, it automatically falls back to a seasonal moving-average model, so the app never breaks.

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@veltory.app` | `Admin@123` |
| Staff | `staff@veltory.app` | `Staff@123` |

The seed creates **Veltory Demo Store** with 2 branches, 3 suppliers, 16 products, 70 days of sales history, expiring batches, dead stock and a pending transfer â€” enough to make every chart and AI answer meaningful.

---

## 5. Environment variables

`backend/.env` (copy from `.env.example`):

| Variable | Purpose | Default |
| --- | --- | --- |
| `PORT` | API port | `4000` |
| `NODE_ENV` | `development` / `production` | `development` |
| `CLIENT_URL` | Allowed CORS origin(s), comma-separated | `http://localhost:5173` |
| `DATABASE_URL` | PostgreSQL connection string | `postgres://veltory:veltory@localhost:5432/veltory` |
| `PGSSL` | `true` when the DB requires SSL (most hosted DBs) | `false` |
| `JWT_SECRET` | Token signing secret â€” change before deploying | dev value |
| `JWT_EXPIRES` | Session lifetime | `7d` |
| `FORECAST_SERVICE_URL` | Python service base URL | `http://localhost:8000` |
| `OPENAI_API_KEY` | Enables OpenAI chat/narratives | empty â†’ rules |
| `OPENAI_MODEL` | Model name | `gpt-4o-mini` |
| `FACEBOOK_APP_ID` / `FACEBOOK_APP_SECRET` | Facebook login | empty |
| `SMTP_*`, `MAIL_FROM` | Email delivery | empty â†’ outbox |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_FROM` | WhatsApp delivery | empty â†’ outbox |
| `JOB_SECRET` | Auth header for the weekly report job | `dev-job-secret` |

`frontend/.env` (optional):

| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | API base, e.g. `https://veltory-api.onrender.com/api` (defaults to `http://localhost:4000/api`) |
| `VITE_FACEBOOK_APP_ID` | Enables the Facebook login button |

Email/WhatsApp without credentials is not an error: messages are written to the notification outbox and shown in **Settings â†’ Recent notifications**.

---

## 6. How the AI works

- **Chat assistant** â€” reads a live snapshot (stock, low stock, expiry, top sellers, dead stock, margins, catalogue) and answers with OpenAI when `OPENAI_API_KEY` is set. Without a key, a deterministic rules engine answers the same questions. The UI labels the source (`OpenAI` or `On-device rules`).
- **Weekly report** â€” computes revenue, profit, orders, units, stock value, restock priorities, expiring batches and dead stock, then writes a narrative (OpenAI or template) and stores it in `reports`.
- **Expiry discounts** â€” discount tiers based on days left (e.g. steeper discounts as expiry approaches); shown on the dashboard and reports.
- **Dead stock** â€” capital tied up in products with no sale in 60 days.
- **Demand forecast** â€” daily units from the stock ledger â†’ Python Holt-Winters (weekly seasonality) â†’ suggested order quantity. Node fallback keeps it working without Python.
- **Voice** â€” browser Web Speech API; language follows the selected UI language (`en-US` / `bn-BD`).

---

## 7. API overview

Base URL: `http://localhost:4000/api`. All routes except auth, health and the storefront webhook require `Authorization: Bearer <token>`.

| Method & path | What it does |
| --- | --- |
| `POST /auth/register` | Create company + admin + default branch |
| `POST /auth/login` | Email/password login |
| `POST /auth/facebook` | Facebook access-token login |
| `GET /auth/me` | Current user + company |
| `PATCH /auth/password` | Change password |
| `GET/PATCH /company` | Company profile, currency, settings |
| `GET/POST /company/staff` | Team list / add member |
| `PATCH/DELETE /company/staff/:id` | Role, branch, activate/deactivate |
| `GET /products` | Search/filter catalogue (`search`, `category`, `low`) |
| `GET /products/meta` | Categories + counts |
| `GET /products/barcode/:code` | Lookup by barcode or SKU |
| `POST /products` | Create product + opening batch |
| `PATCH /products/:id` | Update product |
| `DELETE /products/:id` | Archive product |
| `POST /products/:id/adjust` | Stock in/out/recount/damage/return |
| `POST /sales` | POS sale (stock, batches, ledger, idempotency) |
| `GET /sales` | Recent sales |
| `GET /sales/:id` | Sale + line items |
| `GET /sales/:id/invoice.pdf` | PDF receipt |
| `GET/POST /suppliers` | Directory |
| `GET /suppliers/reorder/suggestions` | Low-stock reorder plan |
| `GET /suppliers/purchase-orders/list` | Purchase orders |
| `POST /suppliers/purchase-orders` | Create PO |
| `PATCH /suppliers/purchase-orders/:id/receive` | Receive PO â†’ stock + batches |
| `GET/POST /branches` | Branches |
| `GET/POST /transfers` | Stock transfers |
| `PATCH /transfers/:id/complete` | Move batches between branches |
| `PATCH /transfers/:id/cancel` | Cancel a pending transfer |
| `GET /reports/dashboard` | KPIs + charts |
| `GET /reports/profit` | Margin by product (30d) |
| `GET /reports/dead-stock` | Dead stock + capital |
| `GET /reports/expiring` | Expiring batches + discounts |
| `GET/POST /reports/weekly` | Latest / generate weekly AI report |
| `GET /reports/export?type=products\|sales\|movements` | CSV export |
| `POST /ai/chat` | Assistant answer |
| `GET /ai/insights` | Action plan + risks |
| `GET /ai/forecast/:productId` | Demand forecast |
| `GET /ops/activity` | Activity history |
| `GET/POST /ops/incidents` | Damaged / returned stock |
| `GET /ops/notifications` | Notification outbox |
| `POST /ops/notifications/send` | Send email/WhatsApp |
| `GET/POST /integrations` | Storefront connections |
| `PATCH/DELETE /integrations/:id` | Toggle / remove |
| `POST /webhooks/orders/:apiKey` | Public storefront order intake |
| `POST /jobs/weekly-report` | Scheduled weekly report (header `x-job-secret`) |

### Login and a sale with curl

```bash
TOKEN=$(curl -s -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@veltory.app","password":"Admin@123"}' | jq -r .token)

curl -X POST http://localhost:4000/api/sales \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "items": [{"productId": "<product-uuid>", "qty": 2}],
    "discount": 20,
    "taxRate": 0,
    "paymentMethod": "cash",
    "customerName": "Nadia",
    "clientRef": "pos-2026-0001"
  }'
```

`clientRef` is the idempotency key: retrying the same reference returns the original sale and does **not** deduct stock twice. The offline POS uses this automatically.

---

## 8. Connect an online store

1. Sign in as **admin** â†’ **Settings â†’ Connect your selling websites** â†’ **Add integration**.
2. Choose a name and channel (`Shopify`, `WooCommerce`, `Custom`).
3. Copy the generated **webhook URL** and **API key**. Treat the URL as a secret.
4. POST orders to it:

```bash
curl -X POST "http://localhost:4000/api/webhooks/orders/vt_live_xxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{
    "externalId": "SHOPIFY-1001",
    "items": [
      { "sku": "BEV-001", "qty": 2 },
      { "sku": "SNK-001", "qty": 1, "price": 55 }
    ],
    "customer": { "name": "Nadia", "phone": "+8801700000000" },
    "discount": 0,
    "paymentMethod": "online"
  }'
```

Response:

```json
{
  "ok": true,
  "duplicate": false,
  "invoiceNo": "INV-2601-0001",
  "total": 335,
  "saleId": "..."
}
```

Rules:

- `sku` matches the product SKU or barcode (case-insensitive).
- Unknown SKUs return **400** with the list of missing SKUs.
- `externalId` makes the call idempotent per integration â€” retries do not double-sell.
- Stock and batches are consumed FIFO by expiry, and the activity log records the channel as `online`.
- In Shopify/WooCommerce, call this URL from an order-created webhook and map line items to SKUs.

---

## 9. Weekly report automation

Generate reports for every company that has `weeklyReport` enabled:

```bash
curl -X POST https://your-api.onrender.com/api/jobs/weekly-report \
  -H "x-job-secret: your-job-secret"
```

The job builds a report per company and emails active admins (or queues the message in the outbox when SMTP is not configured).

- **Render Cron Job** â€” schedule `0 8 * * 1`, command:
  `curl -X POST https://your-api.onrender.com/api/jobs/weekly-report -H "x-job-secret: $JOB_SECRET"`
- **GitHub Actions** â€” run the same `curl` on a `schedule` trigger.
- **Manual** â€” the **Generate report** button in Reports calls the authenticated endpoint.

---

## 10. Offline POS & PWA

- Sales are sent with a `clientRef`. If the network is unavailable, the sale is stored in `localStorage` and shown as **queued**.
- When the browser comes back online (or the user taps the queue badge), the app retries. Successful syncs refresh products and recent sales.
- 4xx responses are dropped rather than retried forever (the payload can never succeed); 5xx responses stay queued.
- The service worker caches the app shell and static assets. **API responses are never cached**, so inventory data is not stale.
- Camera scanning requires **HTTPS** or **localhost**. Manual code entry is always available.

---

## 11. Roles

| Capability | Admin | Staff |
| --- | :---: | :---: |
| Dashboard, reports, AI assistant, activity | âœ… | âœ… |
| Sell in POS, view products | âœ… | âœ… |
| Add/edit/archive products, adjust stock | âœ… | âœ… |
| Create transfers, complete transfers | âœ… | âœ… |
| Suppliers, purchase orders, receiving | âœ… | ðŸ‘ view only |
| Company settings, team, integrations, test notifications | âœ… | ðŸ‘ view only |
| Create/cancel branches | âœ… | ðŸ‘ view only |

Admins cannot demote or deactivate their own account.

---

## 12. Deployment

### Frontend â†’ Vercel

1. Push the repo to GitHub.
2. Vercel â†’ **Add New Project** â†’ import the repo.
3. **Root Directory**: `frontend`
4. Framework preset: **Vite** Â· Build: `npm run build` Â· Output: `dist`
5. Environment variable:
   - `VITE_API_URL=https://your-api.onrender.com/api`
   - optional `VITE_FACEBOOK_APP_ID`
6. Deploy. `frontend/vercel.json` rewrites unknown paths to `index.html` so React Router works on refresh.

### Database â†’ Render PostgreSQL

1. Create a PostgreSQL instance and copy the **external** connection string.
2. From your machine, apply the schema and demo data:

```powershell
$env:DATABASE_URL="postgres://USER:PASS@HOST:5432/DB"
$env:PGSSL="true"
npm.cmd --prefix backend run db:setup
```

Use `npm.cmd --prefix backend run db:schema` if you want the schema **without** demo data. For production, remove the demo company afterwards or start from an empty database.

### API â†’ Render Web Service

- Root directory: `backend`
- Build command: `npm install`
- Start command: `npm start`
- Health check: `/api/health`
- Environment:
  - `DATABASE_URL` = Render **internal** connection string
  - `PGSSL=false` for Render-internal, `true` for external
  - `CLIENT_URL=https://your-app.vercel.app` (comma-separate preview URLs)
  - `JWT_SECRET` = long random string
  - `JOB_SECRET` = long random string
  - `FORECAST_SERVICE_URL=https://your-forecast.onrender.com`
  - optional: `OPENAI_API_KEY`, SMTP, Twilio, Facebook

### Forecasting â†’ Render Web Service

- Root directory: `forecasting`
- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn app:app --host 0.0.0.0 --port $PORT`
- Health check: `/health`

Free instances sleep; the API's built-in fallback covers cold starts.

---

## 13. Troubleshooting

**`npm.ps1 cannot be loaded because running scripts is disabled`**
Use `npm.cmd ...` in PowerShell, or:
```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

**`ECONNREFUSED 127.0.0.1:5432` / `AggregateError`**
Postgres is not running. Start Docker (`docker compose up -d`), start the PostgreSQL service, or fix `DATABASE_URL`. Verify with `psql "postgres://veltory:veltory@localhost:5432/veltory" -c "select 1"`.

**`password authentication failed for user "veltory"`**
The role/database do not match `.env`. Recreate them:
```sql
create role veltory with login password 'veltory';
create database veltory owner veltory;
```
Then `npm.cmd run db:setup`.

**Port already in use**
Change `PORT` in `backend/.env`, or stop the old process:
```powershell
Get-NetTCPConnection -LocalPort 4000 -State Listen | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
```

**Camera scanner does not open**
Use `http://localhost:5173` or HTTPS, allow camera permission, and close other apps using the camera. The manual barcode/SKU field always works.

**Facebook button says it is unavailable**
Set both `FACEBOOK_APP_ID` and `FACEBOOK_APP_SECRET` on the API, and `VITE_FACEBOOK_APP_ID` for the frontend. Facebook requires a valid HTTPS domain in the app dashboard.

**Python install fails on a very new Python version**
`statsmodels` may not have wheels for Python 3.14/3.15 yet. Use Python 3.12, or skip the service â€” the Node fallback produces forecasts automatically.

**`npm run build` fails with â€œApplication Control policy has blocked â€¦ rollup.win32-x64-msvc.nodeâ€**
Some managed Windows machines block native `.node` binaries. Dev mode still works (Vite uses esbuild). To build locally, either allow that file in your organization policy, build on Vercel/CI, or swap Rollup for its WASM build:

```json
// frontend/package.json
"overrides": {
  "rollup": "npm:@rollup/wasm-node@^4.24.0"
}
```

Then delete `frontend/node_modules` + `frontend/package-lock.json` and run `npm.cmd --prefix frontend install` again. Normal machines and Vercel do not need this.

**CORS error in the browser**
Add the exact frontend origin to `CLIENT_URL` (including `https://` and port). Multiple origins are comma-separated.

**Charts or lists are empty**
The demo seed may not have run. Run `npm.cmd run db:setup`, then sign in as the demo admin. New companies start empty by design.

---

## 14. Security notes

- Change `JWT_SECRET`, `JOB_SECRET`, and the demo passwords before going live.
- Integration API keys are bearer secrets embedded in the webhook URL; rotate by deleting and recreating the integration.
- Serve the API over HTTPS. The POS scanner requires HTTPS anyway.
- Back up PostgreSQL regularly (`pg_dump`). Stock history and sale ledgers are the business record.
- Not included yet: refresh tokens, rate limiting, 2FA, email verification, and granular per-branch permissions. Add these before handling high-value or regulated data.
- The rule-based AI never sends your data anywhere. With OpenAI enabled, the snapshot context is sent to OpenAI's API.

---

## 15. Brand assets

Veltory's brand identity â€” the navy-to-green ascending-arrow **V**, the **Veltory** wordmark and the tagline *"Intelligent Inventory. Smarter Business."* â€” is included as the original PNG artwork (transparent backgrounds):

- `frontend/public/logo-mark.png` â€” the mark (sidebar, auth screens)
- `frontend/public/logo-wordmark.png` â€” full lockup with tagline (social `og:image`)
- `frontend/public/logo.png` â€” 512Ã—512 square icon (loading screen, PWA)
- `frontend/public/favicon.png` â€” browser tab icon

SVG recreations (`logo.svg`, `logo-wordmark.svg`, `favicon.svg`) remain as lightweight fallbacks. The wordmark inside `src/components/Logo.jsx` uses live text so it stays readable in both dark and light mode; the mark image itself comes from your supplied artwork. The original source files are also kept in `design/assets/`.

---

## 16. Useful scripts

| Command | Action |
| --- | --- |
| `npm run install:all` | Install frontend + backend packages |
| `npm run install:ai` | Install Python forecasting requirements |
| `npm run db:setup` | Apply schema **and** demo seed |
| `npm run dev` | API + web app |
| `npm run dev:all` | API + web + Python forecasting |
| `npm run dev:api` / `dev:web` / `dev:ai` | Run one service |
| `npm run build` | Production frontend build |
| `npm --prefix backend run db:schema` | Schema only, no demo data |

---

Built for shops that cannot afford to guess.

---

## Project Title: AI Inventory and Sales Forecasting System  ## Team information:  Team name: CSE4104-7B-T05   Section: 7B  Team Leader Name: Nishan Sami  Team Leader ID: 11230321272  ## Member List:  | Name | ID | |------|----| | Fahima Sultana Sakiya  | 11230321254 | | Avishek Banerjee Joy | 11230321263 | | Nishan Sami | 11230321272 | | Sathi Bayragi | 11230321303 |  ## Features:  - ≡ƒöÉ Authentication with Owner and Staff roles - ≡ƒ¢Æ Product, category and supplier management - ≡ƒÆ░ Sales and purchase recording with automatic stock updates - ≡ƒôè Dashboard with sales charts and low-stock alerts - ≡ƒôê Demand forecasting (next 7 to 30 days) - ΓÜá∩╕Å Stock-out risk and reorder recommendations - ≡ƒñû AI assistant for explanations and questions (OpenAI API) - ≡ƒôæ Sales reports (best-selling and slow-moving products)  ## ≡ƒ¢á∩╕Å Technology Stack  | Layer | Technology | |-------|------------| | Frontend | React.js, Tailwind CSS, Recharts | | Backend | Node.js, Express.js | | Database | PostgreSQL | | Forecasting | Python (pandas, Prophet / statsmodels) | | AI | OpenAI API | | Tools | GitHub, Postman, Draw.io, Vercel / Render |  **Stack:** PERN (PostgreSQL, Express, React, Node) + Python + OpenAI API  ## ≡ƒÅù∩╕Å System Architecture  ``` React Frontend  ->  Node.js / Express API  ->  PostgreSQL | +->  Python Forecasting Service +->  OpenAI API (AI advice and chat) ```  **Workflow:** Sales data ΓåÆ Forecast model ΓåÆ Risk and reorder calculation ΓåÆ AI explanation ΓåÆ Dashboard  ## ≡ƒôü Repository Structure  ``` ai-inventory-forecasting/ Γö£ΓöÇΓöÇ README.md Γö£ΓöÇΓöÇ .gitignore Γö£ΓöÇΓöÇ .env.example Γö£ΓöÇΓöÇ docker-compose.yml                 Γöé Γö£ΓöÇΓöÇ docs/ Γöé   Γö£ΓöÇΓöÇ proposal/                     Project proposal Γöé   Γö£ΓöÇΓöÇ srs/                          SRS document Γöé   Γö£ΓöÇΓöÇ diagrams/                     Use case, ER, architecture diagrams Γöé   Γö£ΓöÇΓöÇ api/                          API documentation / Postman collection Γöé   Γö£ΓöÇΓöÇ team/                         Team information sheet, meeting notes Γöé   ΓööΓöÇΓöÇ planning/                     Weekly plan and progress notes Γöé Γö£ΓöÇΓöÇ frontend/                         React.js application Γöé   Γö£ΓöÇΓöÇ public/ Γöé   Γö£ΓöÇΓöÇ src/ Γöé   Γöé   Γö£ΓöÇΓöÇ assets/                   Images, icons Γöé   Γöé   Γö£ΓöÇΓöÇ components/               Reusable UI (Navbar, Table, Chart, Card) Γöé   Γöé   Γö£ΓöÇΓöÇ pages/                    Login, Dashboard, Products, Sales, Γöé   Γöé   Γöé                             Purchases, Forecast, Reports, AIChat, Users Γöé   Γöé   Γö£ΓöÇΓöÇ layouts/                  AuthLayout, MainLayout Γöé   Γöé   Γö£ΓöÇΓöÇ routes/                   Route config and protected routes Γöé   Γöé   Γö£ΓöÇΓöÇ context/                  Auth and app state Γöé   Γöé   Γö£ΓöÇΓöÇ hooks/                    Custom hooks Γöé   Γöé   Γö£ΓöÇΓöÇ services/                 API calls (axios) to the backend Γöé   Γöé   Γö£ΓöÇΓöÇ utils/                    Helpers and formatters Γöé   Γöé   Γö£ΓöÇΓöÇ App.jsx Γöé   Γöé   ΓööΓöÇΓöÇ main.jsx Γöé   Γö£ΓöÇΓöÇ package.json Γöé   Γö£ΓöÇΓöÇ tailwind.config.js Γöé   ΓööΓöÇΓöÇ .env.example Γöé Γö£ΓöÇΓöÇ backend/                          Node.js (Express) REST API Γöé   Γö£ΓöÇΓöÇ src/ Γöé   Γöé   Γö£ΓöÇΓöÇ config/                   DB connection, environment settings Γöé   Γöé   Γö£ΓöÇΓöÇ routes/                   auth, products, sales, purchases, Γöé   Γöé   Γöé                             suppliers, forecast, reports, ai, users Γöé   Γöé   Γö£ΓöÇΓöÇ controllers/              Request handling for each route Γöé   Γöé   Γö£ΓöÇΓöÇ services/                 Business logic (stock, sales, reports) Γöé   Γöé   Γöé   ΓööΓöÇΓöÇ ai/                   aiService.js, prompts/ (OpenAI calls) Γöé   Γöé   Γö£ΓöÇΓöÇ models/                   Database queries / models Γöé   Γöé   Γö£ΓöÇΓöÇ middleware/               JWT auth, role check, validation, errors Γöé   Γöé   Γö£ΓöÇΓöÇ jobs/                     Scheduled nightly forecast job Γöé   Γöé   Γö£ΓöÇΓöÇ utils/                    Logger, response helpers Γöé   Γöé   Γö£ΓöÇΓöÇ app.js                    Express app setup Γöé   Γöé   ΓööΓöÇΓöÇ server.js                 Server entry point Γöé   Γö£ΓöÇΓöÇ tests/                        API and unit tests Γöé   Γö£ΓöÇΓöÇ package.json Γöé   ΓööΓöÇΓöÇ .env.example Γöé Γö£ΓöÇΓöÇ forecasting-service/              Python forecasting module Γöé   Γö£ΓöÇΓöÇ app/ Γöé   Γöé   Γö£ΓöÇΓöÇ main.py                   FastAPI entry point Γöé   Γöé   Γö£ΓöÇΓöÇ forecast.py               Moving average / Prophet models Γöé   Γöé   Γö£ΓöÇΓöÇ risk.py                   Days of stock left, risk, reorder quantity Γöé   Γöé   Γö£ΓöÇΓöÇ db.py                     Reads sales, saves forecasts Γöé   Γöé   ΓööΓöÇΓöÇ config.py Γöé   Γö£ΓöÇΓöÇ scripts/ Γöé   Γöé   ΓööΓöÇΓöÇ generate_demo_data.py     Creates synthetic sales data Γöé   Γö£ΓöÇΓöÇ notebooks/                    Model experiments (optional) Γöé   Γö£ΓöÇΓöÇ tests/ Γöé   Γö£ΓöÇΓöÇ requirements.txt Γöé   ΓööΓöÇΓöÇ .env.example Γöé Γö£ΓöÇΓöÇ database/ Γöé   Γö£ΓöÇΓöÇ schema.sql                    All CREATE TABLE statements Γöé   Γö£ΓöÇΓöÇ seed.sql                      Demo categories, products, suppliers Γöé   Γö£ΓöÇΓöÇ migrations/                   Versioned schema changes Γöé   ΓööΓöÇΓöÇ er-diagram.png Γöé ΓööΓöÇΓöÇ .github/ Γö£ΓöÇΓöÇ workflows/ci.yml              Lint and tests on every push / PR ΓööΓöÇΓöÇ pull_request_template.md ```  ### Folder Overview  | Folder | Purpose | |--------|---------| | `frontend/` | React.js user interface: dashboard, forms, charts, AI chat | | `backend/` | Express REST API: authentication, CRUD, stock logic, reports, AI calls | | `forecasting-service/` | Python service for demand forecasting and stock-out risk | | `database/` | PostgreSQL schema, seed data and migrations | | `docs/` | Proposal, SRS, diagrams, API docs and planning notes | | `.github/` | CI workflow and pull request template |  ### How the Parts Connect  ``` React Frontend  ->  Node.js / Express API  ->  PostgreSQL | +->  Python Forecasting Service +->  OpenAI API (AI advice and chat) ``` ## ABOUT PROJECT :  The AI Inventory and Sales Forecasting System is a web app that helps small shops manage their stock and sales more smartly. Many shops either overstock, which raises storage costs and causes wastage, or run out of popular items and lose customers. Our system uses AI to study past sales, predict future demand, track stock levels, and suggest how much to reorder. It is made for shop owners and staff of grocery stores, pharmacies, and small wholesalers, where owners use the dashboard for buying decisions and staff handle daily sales and stock entry. Unlike traditional systems that only record current stock and past sales, AI can spot sales patterns and forecast what will be needed next. Tools like Zoho Inventory, inFlow, and Odoo manage stock well but are costly, complex, and weak at demand prediction for tiny shops, while Oracle Supply Chain Planning is too expensive for them. Our project combines inventory management, AI sales forecasting, low stock alerts, and smart reorder advice in one simple platform.
