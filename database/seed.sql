-- ============================================================
-- Veltory demo data. Safe to re-run (guards + on conflict).
-- Login: admin@veltory.app / Admin@123
--        staff@veltory.app / Staff@123
-- ============================================================
insert into companies (name, company_code, currency, settings)
values (
  'Veltory Demo Store', 'VEL-DEMO', 'BDT',
  '{"taxRate": 0, "language": "en", "lowStockAlerts": true, "weeklyReport": true, "address": "12 Gulshan Avenue, Dhaka"}'::jsonb
)
on conflict (company_code) do nothing;

do $$
declare
  v_company uuid;
  v_main uuid;
  v_gulshan uuid;
  v_admin uuid;
  v_staff uuid;
  v_supplier uuid;
  v_prod record;
  v_sale uuid;
  v_n int;
  i int;
  j int;
  qty int;
  price numeric;
  d date;
  inv int := 0;
  p record;
begin
  select id into v_company from companies where company_code = 'VEL-DEMO';

  insert into branches (company_id, name, address, phone, is_default)
  select v_company, 'Main Showroom', '12 Gulshan Avenue, Dhaka', '+8801700000001', true
  where not exists (select 1 from branches where company_id = v_company and name = 'Main Showroom');
  insert into branches (company_id, name, address, phone, is_default)
  select v_company, 'Uttara Branch', 'House 7, Sector 4, Uttara', '+8801700000002', false
  where not exists (select 1 from branches where company_id = v_company and name = 'Uttara Branch');

  select id into v_main from branches where company_id = v_company and name = 'Main Showroom';
  select id into v_gulshan from branches where company_id = v_company and name = 'Uttara Branch';

  insert into users (company_id, branch_id, name, email, password_hash, role, avatar_color)
  select v_company, v_main, 'Arif Rahman', 'admin@veltory.app',
         crypt('Admin@123', gen_salt('bf')), 'admin', '#818cf8'
  where not exists (select 1 from users where lower(email) = 'admin@veltory.app');

  insert into users (company_id, branch_id, name, email, password_hash, role, avatar_color)
  select v_company, v_main, 'Nusrat Jahan', 'staff@veltory.app',
         crypt('Staff@123', gen_salt('bf')), 'staff', '#34d399'
  where not exists (select 1 from users where lower(email) = 'staff@veltory.app');

  select id into v_admin from users where lower(email) = 'admin@veltory.app';
  select id into v_staff from users where lower(email) = 'staff@veltory.app';

  insert into suppliers (company_id, name, contact_name, email, phone, whatsapp, address, lead_time_days)
  select * from (values
    (v_company, 'Meghna Distribution', 'Rakib Hasan', 'rakib@meghna.example', '+8801811111111', '+8801811111111', 'Tejgaon I/A, Dhaka', 2),
    (v_company, 'FreshFarm Supply', 'Shila Akter', 'shila@freshfarm.example', '+8801822222222', '+8801822222222', 'Savar, Dhaka', 1),
    (v_company, 'Padma Wholesale', 'Kamal Uddin', 'kamal@padma.example', '+8801833333333', '+8801833333333', 'Narayanganj', 4)
  ) as t(company_id, name, contact_name, email, phone, whatsapp, address, lead_time_days)
  where not exists (select 1 from suppliers s where s.company_id = v_company and s.name = t.name);

  insert into products (company_id, supplier_id, sku, name, category, unit, barcode, cost_price, price, stock_qty, reorder_level, expiry_tracked)
  select v_company, (select id from suppliers where company_id = v_company and name = t.sup),
         t.sku, t.name, t.cat, t.unit, t.barcode, t.cost, t.price, t.stock, t.reorder, t.exp
  from (values
    ('Meghna Distribution', 'BEV-001', 'Cold Brew Coffee 250ml', 'Beverages', 'pcs', '8901234500011', 85, 140, 64, 20, true),
    ('Meghna Distribution', 'BEV-002', 'Sparkling Water 500ml', 'Beverages', 'pcs', '8901234500028', 30, 55, 18, 24, true),
    ('FreshFarm Supply',   'DRY-001', 'Full Cream Milk 1L', 'Dairy', 'pcs', '8901234500035', 75, 110, 12, 18, true),
    ('FreshFarm Supply',   'DRY-002', 'Greek Yogurt 400g', 'Dairy', 'pcs', '8901234500042', 95, 150, 7, 12, true),
    ('FreshFarm Supply',   'SNK-001', 'Oat Energy Bar', 'Snacks', 'pcs', '8901234500059', 28, 55, 120, 30, true),
    ('Meghna Distribution', 'SNK-002', 'Sea Salt Chips 90g', 'Snacks', 'pcs', '8901234500066', 32, 60, 86, 25, true),
    ('Padma Wholesale',    'STA-001', 'A4 Copy Paper (500)', 'Stationery', 'pack', '8901234500073', 320, 470, 44, 10, false),
    ('Padma Wholesale',    'STA-002', 'Gel Pen - Blue', 'Stationery', 'pcs', '8901234500080', 8, 18, 300, 50, false),
    ('FreshFarm Supply',   'HRB-001', 'Aloe Face Wash 100ml', 'Personal Care', 'pcs', '8901234500097', 140, 240, 26, 8, true),
    ('Meghna Distribution', 'HRB-002', 'Vitamin C Serum 30ml', 'Personal Care', 'pcs', '8901234500103', 380, 650, 9, 6, true),
    ('FreshFarm Supply',   'FOD-001', 'Basmati Rice 5kg', 'Grocery', 'bag', '8901234500110', 520, 720, 32, 8, false),
    ('Padma Wholesale',    'FOD-002', 'Sunflower Oil 2L', 'Grocery', 'bottle', '8901234500127', 310, 430, 21, 10, true),
    ('Padma Wholesale',    'ELE-001', 'USB-C Cable 1m', 'Electronics', 'pcs', '8901234500134', 120, 290, 15, 6, false),
    ('Padma Wholesale',    'ELE-002', 'Bluetooth Earbuds', 'Electronics', 'pcs', '8901234500141', 950, 1650, 5, 4, false),
    ('Padma Wholesale',    'SLW-001', 'Winter Jacket - M', 'Apparel', 'pcs', '8901234500158', 1200, 2100, 14, 3, false),
    ('Padma Wholesale',    'SLW-002', 'Canvas Tote Bag', 'Apparel', 'pcs', '8901234500165', 220, 450, 40, 6, false)
  ) as t(sup, sku, name, cat, unit, barcode, cost, price, stock, reorder, exp)
  where not exists (select 1 from products pr where pr.company_id = v_company and pr.sku = t.sku);

  -- batches (stock is stored per product; batches drive expiry intelligence)
  for v_prod in select * from products where company_id = v_company loop
    if not exists (select 1 from product_batches where product_id = v_prod.id) then
      if v_prod.sku = 'DRY-001' then
        insert into product_batches (company_id, product_id, branch_id, batch_no, quantity, expiry_date)
        values (v_company, v_prod.id, v_main, 'B-MILK-A', 4, current_date + 2),
               (v_company, v_prod.id, v_main, 'B-MILK-B', 8, current_date + 12);
      elsif v_prod.sku = 'DRY-002' then
        insert into product_batches (company_id, product_id, branch_id, batch_no, quantity, expiry_date)
        values (v_company, v_prod.id, v_main, 'B-YOG-A', 7, current_date + 4);
      elsif v_prod.sku = 'HRB-002' then
        insert into product_batches (company_id, product_id, branch_id, batch_no, quantity, expiry_date)
        values (v_company, v_prod.id, v_main, 'B-SERUM-A', 9, current_date + 18);
      elsif v_prod.sku = 'SNK-001' then
        insert into product_batches (company_id, product_id, branch_id, batch_no, quantity, expiry_date)
        values (v_company, v_prod.id, v_main, 'B-OAT-A', 60, current_date + 25),
               (v_company, v_prod.id, v_main, 'B-OAT-B', 60, current_date + 90);
      elsif v_prod.expiry_tracked then
        insert into product_batches (company_id, product_id, branch_id, batch_no, quantity, expiry_date)
        values (v_company, v_prod.id, v_main, 'B-' || v_prod.sku, v_prod.stock_qty, current_date + 45 + floor(random() * 120)::int);
      else
        insert into product_batches (company_id, product_id, branch_id, batch_no, quantity, expiry_date)
        values (v_company, v_prod.id, v_main, 'B-' || v_prod.sku, v_prod.stock_qty, null);
      end if;
    end if;
  end loop;

  -- 70 days of sales history so charts and forecasts have signal
  if not exists (select 1 from sales where company_id = v_company) then
    for i in 1..70 loop
      d := current_date - (70 - i);
      for v_n in 1..(1 + floor(random() * 3)::int) loop
        inv := inv + 1;
        insert into sales (company_id, branch_id, invoice_no, customer_name, subtotal, total,
                           payment_method, channel, sold_by, created_at)
        values (v_company, v_main, 'SEED-' || lpad(inv::text, 5, '0'), 'Walk-in', 0, 0,
                (array['cash', 'bkash', 'card'])[1 + floor(random() * 3)],
                'pos', v_admin, d + (9 + random() * 9) * interval '1 hour')
        returning id into v_sale;

        for j in 1..(1 + floor(random() * 3)::int) loop
          select * into v_prod from products
          where company_id = v_company and sku not in ('SLW-001', 'SLW-002')
          order by random() limit 1;
          qty := 1 + floor(random() * 3)::int;
          price := v_prod.price;
          insert into sale_items (sale_id, product_id, name_snapshot, qty, unit_price, unit_cost, line_total)
          values (v_sale, v_prod.id, v_prod.name, qty, price, v_prod.cost_price, price * qty);
          update products set stock_qty = greatest(stock_qty - qty, 0) where id = v_prod.id;
          insert into stock_movements (company_id, product_id, branch_id, type, qty, reference, user_id, created_at)
          values (v_company, v_prod.id, v_main, 'sale', -qty, 'SEED-' || lpad(inv::text, 5, '0'), v_admin,
                  d + interval '10 hour');
        end loop;

        update sales s
        set subtotal = coalesce((select sum(line_total) from sale_items where sale_id = v_sale), 0),
            total = coalesce((select sum(line_total) from sale_items where sale_id = v_sale), 0)
        where id = v_sale;
      end loop;

      -- weekly replenishment keeps the demo realistic; three items are
      -- deliberately left without restock so low-stock alerts still fire.
      if i % 7 = 0 then
        for v_prod in select * from products where company_id = v_company loop
          if v_prod.sku not in ('DRY-002', 'BEV-002', 'ELE-002') then
            qty := 6 + floor(random() * 7)::int;
            update products set stock_qty = stock_qty + qty where id = v_prod.id;
            insert into stock_movements (company_id, product_id, branch_id, type, qty, reference, user_id, created_at)
            values (v_company, v_prod.id, v_main, 'in', qty, 'SEED-RESTOCK-' || i, v_admin, d + interval '7 hour');
            if v_prod.expiry_tracked then
              insert into product_batches (company_id, product_id, branch_id, batch_no, quantity, expiry_date)
              values (v_company, v_prod.id, v_main, 'B-R-' || v_prod.sku || '-' || i, qty,
                      current_date + 60 + floor(random() * 120)::int);
            else
              insert into product_batches (company_id, product_id, branch_id, batch_no, quantity, expiry_date)
              values (v_company, v_prod.id, v_main, 'B-R-' || v_prod.sku || '-' || i, qty, null);
            end if;
          end if;
        end loop;
      end if;
    end loop;

    -- make the two slow movers genuinely dead stock
    delete from sale_items where product_id in (select id from products where sku in ('SLW-001', 'SLW-002'));
    delete from stock_movements where product_id in (select id from products where sku in ('SLW-001', 'SLW-002'));

    -- reconcile batches with company stock after the simulated sales.
    -- Sales consume the earliest expiry first, so trim the same way (FIFO).
    for v_prod in select * from products where company_id = v_company loop
      select coalesce(sum(quantity), 0)::int into v_n
      from product_batches where product_id = v_prod.id;
      qty := v_n - v_prod.stock_qty; -- excess batch units to remove
      if qty > 0 then
        for p in select id, quantity from product_batches
                 where product_id = v_prod.id and quantity > 0
                 order by expiry_date nulls last, received_at
        loop
          exit when qty <= 0;
          if p.quantity <= qty then
            update product_batches set quantity = 0 where id = p.id;
            qty := qty - p.quantity;
          else
            update product_batches set quantity = p.quantity - qty where id = p.id;
            qty := 0;
          end if;
        end loop;
      end if;
    end loop;

    insert into activity_log (company_id, user_id, action, entity, meta)
    values (v_company, v_admin, 'seed.created', 'company', '{"note":"Demo dataset generated"}'::jsonb);
  end if;

  -- one pending transfer to demo multi-branch flows
  if not exists (select 1 from transfers where company_id = v_company) then
    insert into transfers (company_id, from_branch, to_branch, status, note, created_by)
    values (v_company, v_main, v_gulshan, 'pending', 'Weekend replenishment', v_admin);
    insert into transfer_items (transfer_id, product_id, qty)
    select t.id, prod.id, 5 from transfers t, products prod
    where t.company_id = v_company and prod.company_id = v_company and prod.sku = 'SNK-001'
    limit 1;
  end if;
end $$;
