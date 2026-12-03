-- ============================================================
-- Veltory - multi-tenant inventory, POS & forecasting schema
-- PostgreSQL 14+
-- ============================================================
create extension if not exists pgcrypto;

-- ---------- Tenants ----------
create table if not exists companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  company_code text not null unique,
  currency text not null default 'BDT',
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists branches (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  name text not null,
  address text,
  phone text,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  branch_id uuid references branches(id) on delete set null,
  name text not null,
  email text not null,
  password_hash text,
  role text not null default 'staff' check (role in ('admin', 'staff')),
  provider text not null default 'local',
  facebook_id text,
  avatar_color text default '#818cf8',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index if not exists users_email_ci on users (lower(email));
create index if not exists users_company_idx on users (company_id);

-- ---------- Catalogue ----------
create table if not exists suppliers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  name text not null,
  contact_name text,
  email text,
  phone text,
  whatsapp text,
  address text,
  lead_time_days integer not null default 3,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  supplier_id uuid references suppliers(id) on delete set null,
  sku text not null,
  name text not null,
  category text not null default 'General',
  unit text not null default 'pcs',
  barcode text,
  cost_price numeric(12, 2) not null default 0,
  price numeric(12, 2) not null default 0,
  stock_qty integer not null default 0,
  reorder_level integer not null default 5,
  expiry_tracked boolean not null default true,
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists products_company_sku on products (company_id, lower(sku));
create index if not exists products_company_idx on products (company_id);
create index if not exists products_barcode_idx on products (company_id, barcode);

create table if not exists product_batches (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  branch_id uuid references branches(id) on delete cascade,
  batch_no text,
  quantity integer not null default 0,
  expiry_date date,
  received_at timestamptz not null default now()
);
create index if not exists batches_product_idx on product_batches (product_id, expiry_date);

-- ---------- Stock ledger ----------
create table if not exists stock_movements (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  branch_id uuid references branches(id) on delete set null,
  type text not null check (type in ('in', 'out', 'adjust', 'sale', 'transfer_in', 'transfer_out', 'damage', 'return')),
  qty integer not null,
  reference text,
  note text,
  user_id uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists movements_company_idx on stock_movements (company_id, created_at desc);
create index if not exists movements_product_idx on stock_movements (product_id, created_at desc);

-- ---------- Sales / POS ----------
create table if not exists sales (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  branch_id uuid references branches(id) on delete set null,
  invoice_no text not null,
  customer_name text default 'Walk-in',
  customer_phone text,
  subtotal numeric(12, 2) not null default 0,
  discount numeric(12, 2) not null default 0,
  tax numeric(12, 2) not null default 0,
  total numeric(12, 2) not null default 0,
  payment_method text not null default 'cash',
  channel text not null default 'pos' check (channel in ('pos', 'online')),
  status text not null default 'paid' check (status in ('paid', 'due', 'refunded')),
  client_ref text,
  note text,
  sold_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index if not exists sales_company_invoice on sales (company_id, invoice_no);
create unique index if not exists sales_client_ref on sales (company_id, client_ref) where client_ref is not null;
create index if not exists sales_company_date on sales (company_id, created_at desc);

create table if not exists sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references sales(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  name_snapshot text not null,
  qty integer not null,
  unit_price numeric(12, 2) not null,
  unit_cost numeric(12, 2) not null default 0,
  line_total numeric(12, 2) not null
);

-- ---------- Purchasing ----------
create table if not exists purchase_orders (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  supplier_id uuid references suppliers(id) on delete set null,
  branch_id uuid references branches(id) on delete set null,
  po_no text not null,
  status text not null default 'draft' check (status in ('draft', 'sent', 'received', 'cancelled')),
  expected_date date,
  total numeric(12, 2) not null default 0,
  notes text,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index if not exists po_company_no on purchase_orders (company_id, po_no);

create table if not exists purchase_order_items (
  id uuid primary key default gen_random_uuid(),
  po_id uuid not null references purchase_orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  qty integer not null,
  unit_cost numeric(12, 2) not null default 0
);

-- ---------- Transfers ----------
create table if not exists transfers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  from_branch uuid references branches(id) on delete set null,
  to_branch uuid references branches(id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'completed', 'cancelled')),
  note text,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists transfer_items (
  id uuid primary key default gen_random_uuid(),
  transfer_id uuid not null references transfers(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  qty integer not null
);

-- ---------- Damaged / returned ----------
create table if not exists incidents (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  branch_id uuid references branches(id) on delete set null,
  type text not null check (type in ('damage', 'return')),
  qty integer not null,
  reason text,
  refund_amount numeric(12, 2) not null default 0,
  user_id uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------- Integrations / notifications ----------
create table if not exists integrations (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  name text not null,
  channel text not null default 'custom' check (channel in ('shopify', 'woocommerce', 'custom')),
  api_key text not null unique,
  is_active boolean not null default true,
  last_sync_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  channel text not null check (channel in ('email', 'whatsapp')),
  recipient text not null,
  subject text,
  body text not null,
  status text not null default 'queued',
  error text,
  created_at timestamptz not null default now()
);

-- ---------- AI reports ----------
create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  kind text not null default 'weekly',
  period_start date,
  period_end date,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

-- ---------- Audit trail ----------
create table if not exists activity_log (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  user_id uuid references users(id) on delete set null,
  action text not null,
  entity text,
  entity_id text,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists activity_company_idx on activity_log (company_id, created_at desc);
