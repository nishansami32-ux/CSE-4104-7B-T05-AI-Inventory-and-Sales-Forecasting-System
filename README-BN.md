# Veltory — সেটআপ নির্দেশিকা (বাংলা)

**Veltory** হলো দোকান, শোরুম ও ছোট কোম্পানির জন্য AI-চালিত ইনভেন্টরি, POS ও বিক্রি-পূর্বাভাস ওয়েব অ্যাপ। নিচে ধাপে ধাপে পুরো প্রকল্পটি নিজের কম্পিউটার ও পরে অনলাইনে চালু করার নির্দেশ দেওয়া আছে।

---

## ১. কী কী লাগবে

| সফটওয়্যার | সংস্করণ | কেন লাগবে |
| --- | --- | --- |
| Node.js | ১৮ বা তার বেশি (Node 26-এ টেস্ট করা) | Backend + Frontend চালাতে |
| PostgreSQL | ১৪ বা তার বেশি **অথবা** Docker Desktop | ডাটাবেস |
| Python | ৩.১০–৩.১৩ (**ঐচ্ছিক**) | শুধু Python forecasting সার্ভিসের জন্য |
| VS Code | যেকোনো সংস্করণ | কোড এডিট করতে |

> Python না ইনস্টল করলেও অ্যাপ চলবে — forecasting-এর জন্য Node-এর ভেতরে একটি ব্যাকআপ (fallback) মডেল আছে।

---

## ২. প্রজেক্ট ফোল্ডার খুলুন

```powershell
cd "C:\Users\HP\Documents\Default Project"
code .
```

আপনি যদি `.zip` ফাইলটি নতুন জায়গায় Extract করে থাকেন, তবে সেই ফোল্ডারে গিয়ে `code .` লিখুন।

ফোল্ডার গঠন:

```
Veltory/
├─ README.md              ইংরেজি পূর্ণ নির্দেশিকা
├─ README-BN.md           এই বাংলা নির্দেশিকা
├─ VELTORY-ALL-CODE.md    সব ফাইলের কোড এক ফাইলে
├─ Veltory-source.zip     কোডের কম্প্রেসড কপি
├─ package.json           মূল স্ক্রিপ্ট
├─ docker-compose.yml     PostgreSQL কন্টেইনার
├─ db/                    schema.sql, seed.sql
├─ backend/               Express API
├─ frontend/              React ওয়েব অ্যাপ
└─ forecasting/           Python FastAPI সার্ভিস
```

---

## ৩. ধাপে ধাপে ইনস্টল ও চালু (Windows PowerShell)

### ধাপ ৩.১ — প্যাকেজ ইনস্টল করুন

```powershell
npm.cmd run install:all
```

একটি কমান্ডেই frontend ও backend-এর সব লাইব্রেরি ইনস্টল হয়ে যাবে।

> PowerShell-এ `npm` লিখলে যদি **"npm.ps1 cannot be loaded"** এরর দেখা যায়, তবে সব জায়গায় `npm.cmd` ব্যবহার করুন। অথবা একবার চালান:
> `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass`

### ধাপ ৩.২ — Environment ফাইল তৈরি করুন

```powershell
copy backend\.env.example backend\.env
```

`backend\.env` ফাইলে ডাটাবেস সংযোগ, JWT secret ইত্যাদি থাকে। এটি এখনই আছে; না থাকলে উপরের কমান্ডটি চালান।

### ধাপ ৩.৩ — ডাটাবেস চালু করুন

**option A — Docker (সবচেয়ে সহজ):**

```powershell
docker compose up -d
```

এটি PostgreSQL 16 চালু করবে এবং `schema.sql` + `seed.sql` নিজে থেকেই Apply করে দেবে (ডেমো ডাটা সহ)।

**option B — আপনার নিজের PostgreSQLinstallation:**

প্রথমে psql বা pgAdmin-এ এই দুটি কমান্ড চালান:

```sql
create role veltory with login password 'veltory';
create database veltory owner veltory;
```

এরপর প্রজেক্ট রুট থেকে:

```powershell
npm.cmd run db:setup
```

**Docker/installation ছাড়াই যদি PostgreSQL আগ থেকে ইনস্টল থাকে**, তবে এই হেল্পারটি চালালেই সব কাজ হয় (আপনার postgres password জিজ্ঞেস করবে, role/db বানাবে, ownership ও pgcrypto ঠিক করবে, schema+seed Apply করবে):

```powershell
.\setup-local-db.ps1
```

কেবল schema চাই (ডেমো ডাটা ছাড়া):

```powershell
npm.cmd --prefix backend run db:schema
```

### ধাপ ৩.৪ — অ্যাপ চালু করুন

```powershell
npm.cmd run dev
```

দুটি সার্ভিস একসাথে চলবে:

- **ওয়েব অ্যাপ:** http://localhost:5173
- **API:** http://localhost:4000/api

ব্রাউজারে http://localhost:5173 খুলুন।

### ধাপ ৩.৫ — ডেমো অ্যাকাউন্ট দিয়ে লগ ইন করুন

| ভূমিকা | ইমেইল | পাসওয়ার্ড |
| --- | --- | --- |
| Admin | `admin@veltory.app` | `Admin@123` |
| Staff | `staff@veltory.app` | `Staff@123` |

ডেমো ডাটায় আছে: ২টি ব্রাঞ্চ, ৩টি সরবরাহকারী, ১৬টি পণ্য, ৭০ দিনের বিক্রিHistory, মেয়াদ শেষ হতে চলা ব্যাচ, dead stock এবং একটি pending stock transfer — তাই সব চার্ট ও AI উত্তর অর্থবহ দেখাবে।

---

## ৩.৬ একই Wi-Fi-র মোবাইল/অন্য কম্পিউটার থেকে খোলা

আপনার কম্পিউটারের LAN IP হলো **192.168.1.6**। নিচের দুটি ফাইল ইতিমধ্যে সেই অনুযায়ী সেট করা আছে:

- `frontend\.env` → `VITE_API_URL=http://192.168.1.6:4000/api`
- `backend\.env` → `CLIENT_URL=http://localhost:5173,http://192.168.1.6:5173`

এখন `npm.cmd run dev` চালু রেখে, মোবাইল বা অন্য কম্পিউটার থেকে **একই Wi-Fi**-তে কানেক্ট করে খুলুন:

```
http://192.168.1.6:5173
```

- Windows Firewall-এ Node.js-এর inbound rule থাকতে হবে (ইনস্টলের সময় সাধারণত হয়ে যায়)।
- ক্যামেরা barcode scanner শুধু `localhost` বা HTTPS-এ কাজ করে; LAN HTTP-তে ম্যানুয়াল barcode ইনপুট ব্যবহার করুন।
Wi-Fi/IP বদলে গেলে ওই দুটি `.env` আপডেট করে dev server আবার চালু করুন।

**ইন্টারনেটের যেকোনো জায়গা থেকে** খোলার জন্য নিচের §৯ অনুযায়ী Vercel/Render-এ Deploy করুন, তারপর Vercel URL-টি যেকোনো ডিভাইসে শেয়ার করুন।

---

## ৪. প্রথমবার নিজের কোম্পানি তৈরি করুন (ঐচ্ছিক)

লগ ইন পেজে **Register**-এ ক্লিক করুন → কোম্পানির নাম, company code, ইমেইল ও পাসওয়ার্ড দিন → Admin অ্যাকাউন্ট তৈরি হবে। পরে Settings → Team থেকে Staff যোগ করুন।

Facebook লগ ইন চালু করতে `backend\.env`-এ `FACEBOOK_APP_ID` ও `FACEBOOK_APP_SECRET` এবং `frontend\.env`-এ `VITE_FACEBOOK_APP_ID` বসান (Facebook-এ HTTPS ডোমেইন যাচাই করতে হবে)।

---

## ৫. Python forecasting সার্ভিস (ঐচ্ছিক)

```powershell
python -m venv forecasting\.venv
forecasting\.venv\Scripts\Activate.ps1
python -m pip install -r forecasting\requirements.txt
npm.cmd run dev:all
```

`npm.cmd run dev:all` একসাথে API + ওয়েব + Python সার্ভিস (পোর্ট 8000) চালু করে। Python না চালু করলেও অ্যাপ স্বয়ংক্রিয়ভাবে Node-এর fallback মডেল ব্যবহার করে।

> আপনার Python যদি 3.14/3.15 হয়, `statsmodels`-এর wheel পাওয়া যায় না — Python 3.12 ব্যবহার করুন বা এই সার্ভিসটি এড়িয়ে চলুন।

---

## ৬. অনলাইন স্টোর সংযোগ করুন (Shopify / WooCommerce / Custom)

১. Admin হিসেবে লগ ইন করুন → **Settings → Connect your selling websites → Add integration**।
২. নাম ও channel বেছে API key + webhook URL কপি করুন (URL ও key গোপন রাখুন)।
৩. আপনার স্টোর থেকে অর্ডার তৈরি হলে এই URL-এ POST করুন:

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

- `sku` পণ্যের SKU বা barcode-এর সাথে মিলে (case-insensitive)।
- `externalId` একই অর্ডার বার বার পাঠালে স্টক দুইবার কাটা যাবে না (idempotency)।
- স্টক মেয়াদ অনুযায়ী FIFO পদ্ধতিতে কমবে এবং activity log-এ channel = `online` লিখবে।

---

## ৭. সাপ্তাহিক AI রিপোর্ট অটোমেশন

```bash
curl -X POST http://localhost:4000/api/jobs/weekly-report \
  -H "x-job-secret: dev-job-secret"
```

Render Cron Job বা GitHub Actions-এ সপ্তাহে একবার (`0 8 * * 1`) এই কমান্ডটি চালান। Reports পেজে **Generate report** বাটন দিয়েও তৈরি করা যায়।

---

## ৮. OpenAI, Email ও WhatsApp (ঐচ্ছিক)

`backend\.env`-এ বসান:

```
OPENAI_API_KEY=your-key          # AI chat ও রিপোর্ট OpenAI দিয়ে চলবে
SMTP_HOST=smtp.example.com       # Email পাঠানোর জন্য
SMTP_PORT=587
SMTP_USER=...
SMTP_PASS=...
TWILIO_ACCOUNT_SID=...           # WhatsApp-এর জন্য
TWILIO_AUTH_TOKEN=...
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
```

কোনো key না দিলে অ্যাপ ঠিকই চলে: AI **rule-based fallback** মডেল ব্যবহার করে, আর email/WhatsApp বার্তা **Settings → Recent notifications**-এ queued হিসেবে দেখা যায়।

---

## ৯. অনলাইনে Deploy করুন

### Frontend → Vercel
1. GitHub-এ প্রজেক্ট push করুন → Vercel-এ import করুন।
2. **Root Directory:** `frontend`, Framework: **Vite**, Build: `npm run build`, Output: `dist`।
3. Environment variable: `VITE_API_URL=https://your-api.onrender.com/api`।

### Database → Render PostgreSQL
নতুন PostgreSQL ইনস্ট্যান্স তৈরি করে external connection string কপি করুন, তারপর নিজের মেশিন থেকে:

```powershell
$env:DATABASE_URL="postgres://USER:PASS@HOST:5432/DB"
$env:PGSSL="true"
npm.cmd --prefix backend run db:setup
```

### API → Render Web Service
- Root directory: `backend`
- Build: `npm install` · Start: `npm start` · Health: `/api/health`
- Environment: `DATABASE_URL` (Render internal), `PGSSL=false`, `CLIENT_URL=https://your-app.vercel.app`, `JWT_SECRET`, `JOB_SECRET`, `FORECAST_SERVICE_URL`।

### Forecasting → Render Web Service
- Root: `forecasting` · Build: `pip install -r requirements.txt`
- Start: `uvicorn app:app --host 0.0.0.0 --port $PORT` · Health: `/health`

Deploy-এর আগে `JWT_SECRET`, `JOB_SECRET` এবং ডেমো পাসওয়ার্ড অবশ্যই বদলে নিন।

---

## ১০. সাধারণ সমস্যা ও সমাধান

| সমস্যা | সমাধান |
| --- | --- |
| `npm.ps1 cannot be loaded` | `npm.cmd` ব্যবহার করুন বা `Set-ExecutionPolicy -Scope Process Bypass` চালান |
| `ECONNREFUSED 127.0.0.1:5432` | Postgres চালু নেই — `docker compose up -d` চালান বা `DATABASE_URL` ঠিক করুন |
| `password authentication failed` | role/db মিলছে না — `create role veltory with login password 'veltory'; create database veltory owner veltory;` তারপর `npm.cmd run db:setup` |
| Camera scanner খুলছে না | `http://localhost` বা HTTPS ব্যবহার করুন, camera permission দিন; ম্যানুয়াল barcode ইনপুট সবসময় কাজ করে |
| `npm run build` ব্লক হয় (Application Control policy) | এটি এই মেশিনের নীতি, কোডের সমস্যা নয় — Vite dev চলে, Vercel-এ build চলবে। বিস্তারিত README.md §13 |
| CORS error | `CLIENT_URL`-এ frontend-এর ঠিক originটি (httpsসহ) যোগ করুন |
| চার্ট খালি | `npm.cmd run db:setup` চালু করে ডেমো admin দিয়ে লগ ইন করুন |

---

## ১১. লোগো

`frontend/public/`-এ তিনটি SVG আছে: `logo.svg`, `logo-wordmark.svg`, `favicon.svg`। আপনার নিজের লোগো থাকলে একই নামে এই ফাইলগুলো বদলে দিলেই সব পেজে নতুন লোগো দেখা যাবে।

---

**সাহায্য:** সম্পূর্ণ ইংরেজি ডকুমেন্টেশন `README.md`-এ এবং সব ফাইলের কোড `VELTORY-ALL-CODE.md`-এ আছে।

Built for shops that cannot afford to guess.
