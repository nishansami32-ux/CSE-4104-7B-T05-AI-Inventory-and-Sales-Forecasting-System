import { Router } from 'express';
import { query } from '../db.js';
import { auth } from '../middleware/auth.js';
import { ah } from '../utils/async.js';
import { buildWeeklyReport } from '../services/report.js';
import { discountForDays } from '../services/snapshot.js';

const router = Router();
router.use(auth);

router.get('/dashboard', ah(async (req, res) => {
  const companyId = req.user.companyId;

  const [kpis, series, topProducts, categories, lowStock, expiring, recentSales, deadStock] = await Promise.all([
    query(
      `select
         (select count(*)::int from products where company_id = $1 and is_active) as product_count,
         (select coalesce(sum(stock_qty * cost_price),0) from products where company_id = $1 and is_active) as stock_value,
         (select count(*)::int from products where company_id = $1 and is_active and stock_qty <= reorder_level) as low_stock_count,
         (select coalesce(sum(total),0) from sales where company_id = $1 and created_at >= current_date) as sales_today,
         (select coalesce(sum(total),0) from sales where company_id = $1 and created_at >= current_date - 7) as revenue_7d,
         (select coalesce(sum(total),0) from sales where company_id = $1 and created_at >= current_date - 30) as revenue_30d,
         (select coalesce(sum((si.unit_price - si.unit_cost) * si.qty),0)
            from sale_items si join sales s on s.id = si.sale_id
           where s.company_id = $1 and s.created_at >= current_date - 30) as profit_30d,
         (select count(*)::int from sales where company_id = $1 and created_at >= current_date - 30) as orders_30d,
         (select count(*)::int from product_batches b join products p on p.id = b.product_id
           where b.company_id = $1 and b.quantity > 0 and b.expiry_date is not null
             and b.expiry_date <= current_date + 30) as expiring_count,
         (select coalesce(sum(p.stock_qty * p.cost_price),0) from products p
           where p.company_id = $1 and p.stock_qty > 0
             and not exists (select 1 from sale_items si join sales s on s.id = si.sale_id
                             where si.product_id = p.id and s.created_at >= current_date - 60)) as dead_stock_value,
         (select count(*)::int from users where company_id = $1 and is_active) as staff_count`,
      [companyId],
    ),
    query(
      `select d::date as date,
              coalesce(sum(s.total),0) as revenue,
              count(s.id)::int as orders
       from generate_series(current_date - 29, current_date, interval '1 day') d
       left join sales s on s.company_id = $1
         and s.created_at >= d and s.created_at < d + interval '1 day'
       group by d order by d`,
      [companyId],
    ),
    query(
      `select si.name_snapshot as name, sum(si.qty)::int as units,
              round(sum(si.line_total),2) as revenue,
              round(sum((si.unit_price - si.unit_cost) * si.qty),2) as profit
       from sale_items si join sales s on s.id = si.sale_id
       where s.company_id = $1 and s.created_at >= current_date - 30
       group by si.name_snapshot order by revenue desc limit 6`,
      [companyId],
    ),
    query(
      `select category, count(*)::int as products, coalesce(sum(stock_qty),0)::int as units,
              round(coalesce(sum(stock_qty * cost_price),0),2) as value
       from products where company_id = $1 and is_active
       group by category order by value desc limit 8`,
      [companyId],
    ),
    query(
      `select id, name, sku, stock_qty, reorder_level, unit, price, cost_price
       from products where company_id = $1 and is_active and stock_qty <= reorder_level
       order by (stock_qty::float / greatest(reorder_level,1)) asc limit 8`,
      [companyId],
    ),
    query(
      `select b.id, b.batch_no, b.quantity, b.expiry_date,
              (b.expiry_date - current_date) as days_left,
              p.id as product_id, p.name, p.sku, p.price
       from product_batches b join products p on p.id = b.product_id
       where b.company_id = $1 and b.quantity > 0 and b.expiry_date is not null
         and b.expiry_date <= current_date + 30
       order by b.expiry_date asc limit 8`,
      [companyId],
    ),
    query(
      `select s.id, s.invoice_no, s.customer_name, s.total, s.payment_method, s.channel,
              s.created_at, u.name as sold_by_name,
              (select count(*)::int from sale_items si where si.sale_id = s.id) as item_count
       from sales s left join users u on u.id = s.sold_by
       where s.company_id = $1 order by s.created_at desc limit 6`,
      [companyId],
    ),
    query(
      `select p.id, p.name, p.sku, p.stock_qty, p.cost_price,
              round(p.stock_qty * p.cost_price,2) as capital
       from products p where p.company_id = $1 and p.stock_qty > 0
         and not exists (select 1 from sale_items si join sales s on s.id = si.sale_id
                         where si.product_id = p.id and s.created_at >= current_date - 60)
       order by capital desc limit 6`,
      [companyId],
    ),
  ]);

  res.json({
    kpis: kpis.rows[0],
    series: series.rows,
    topProducts: topProducts.rows,
    categories: categories.rows,
    lowStock: lowStock.rows,
    expiring: expiring.rows.map((b) => ({ ...b, suggested_discount: discountForDays(b.days_left) })),
    recentSales: recentSales.rows,
    deadStock: deadStock.rows,
  });
}));

router.get('/profit', ah(async (req, res) => {
  const { rows } = await query(
    `select p.id, p.name, p.sku, p.category, p.stock_qty, p.price, p.cost_price,
            round(((p.price - p.cost_price) / nullif(p.price,0)) * 100, 1) as margin_pct,
            coalesce(x.units,0)::int as units_30d,
            coalesce(x.revenue,0) as revenue_30d,
            coalesce(x.profit,0) as profit_30d
     from products p
     left join (
       select si.product_id, sum(si.qty) as units, sum(si.line_total) as revenue,
              sum((si.unit_price - si.unit_cost) * si.qty) as profit
       from sale_items si join sales s on s.id = si.sale_id
       where s.company_id = $1 and s.created_at >= current_date - 30
       group by si.product_id
     ) x on x.product_id = p.id
     where p.company_id = $1 and p.is_active
     order by coalesce(x.profit,0) desc, p.name`,
    [req.user.companyId],
  );
  res.json({ products: rows });
}));

router.get('/dead-stock', ah(async (req, res) => {
  const days = Math.min(Math.max(Number(req.query.days) || 60, 7), 365);
  const { rows } = await query(
    `select p.id, p.name, p.sku, p.category, p.stock_qty, p.cost_price, p.price,
            round(p.stock_qty * p.cost_price,2) as capital,
            (select max(s.created_at) from sale_items si join sales s on s.id = si.sale_id
              where si.product_id = p.id) as last_sold
     from products p
     where p.company_id = $1 and p.is_active and p.stock_qty > 0
       and not exists (select 1 from sale_items si join sales s on s.id = si.sale_id
                       where si.product_id = p.id and s.created_at >= current_date - ($2::int * interval '1 day'))
     order by capital desc`,
    [req.user.companyId, days],
  );
  const capital = rows.reduce((sum, r) => sum + Number(r.capital), 0);
  res.json({ products: rows, capital: Math.round(capital * 100) / 100, windowDays: days });
}));

router.get('/expiring', ah(async (req, res) => {
  const days = Math.min(Math.max(Number(req.query.days) || 30, 1), 180);
  const { rows } = await query(
    `select b.id, b.batch_no, b.quantity, b.expiry_date,
            (b.expiry_date - current_date) as days_left,
            p.id as product_id, p.name, p.sku, p.category, p.price, p.cost_price,
            br.name as branch_name
     from product_batches b
     join products p on p.id = b.product_id
     left join branches br on br.id = b.branch_id
     where b.company_id = $1 and b.quantity > 0 and b.expiry_date is not null
       and b.expiry_date <= current_date + ($2::int * interval '1 day')
     order by b.expiry_date asc`,
    [req.user.companyId, days],
  );
  res.json({
    batches: rows.map((b) => ({
      ...b,
      suggested_discount: discountForDays(b.days_left),
      at_risk_value: Math.round(b.price * b.quantity * 100) / 100,
    })),
    windowDays: days,
  });
}));

router.get('/weekly', ah(async (req, res) => {
  const { rows } = await query(
    `select * from reports where company_id = $1 and kind = 'weekly'
     order by created_at desc limit 1`,
    [req.user.companyId],
  );
  res.json({ report: rows[0] || null });
}));

router.post('/weekly', ah(async (req, res) => {
  const report = await buildWeeklyReport(req.user.companyId);
  res.status(201).json({ report });
}));

/* ---------------- CSV export ---------------- */

const escapeCsv = (value) => {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

function toCsv(rows, columns) {
  const head = columns.map((c) => escapeCsv(c.label)).join(',');
  const body = rows.map((row) => columns.map((c) => escapeCsv(typeof c.value === 'function' ? c.value(row) : row[c.key])).join(','));
  return `\uFEFF${[head, ...body].join('\r\n')}`;
}

router.get('/export', ah(async (req, res) => {
  const type = String(req.query.type || 'products');
  let rows;
  let columns;
  let filename;

  if (type === 'sales') {
    rows = (await query(
      `select s.invoice_no, s.created_at, s.customer_name, s.customer_phone, s.channel,
              s.payment_method, s.status, s.subtotal, s.discount, s.tax, s.total,
              u.name as sold_by, b.name as branch_name,
              (select count(*)::int from sale_items si where si.sale_id = s.id) as items
       from sales s left join users u on u.id = s.sold_by
       left join branches b on b.id = s.branch_id
       where s.company_id = $1 order by s.created_at desc limit 5000`,
      [req.user.companyId],
    )).rows;
    columns = [
      { key: 'invoice_no', label: 'Invoice' },
      { key: 'created_at', label: 'Date', value: (r) => new Date(r.created_at).toISOString() },
      { key: 'customer_name', label: 'Customer' },
      { key: 'customer_phone', label: 'Phone' },
      { key: 'channel', label: 'Channel' },
      { key: 'payment_method', label: 'Payment' },
      { key: 'status', label: 'Status' },
      { key: 'items', label: 'Items' },
      { key: 'subtotal', label: 'Subtotal' },
      { key: 'discount', label: 'Discount' },
      { key: 'tax', label: 'Tax' },
      { key: 'total', label: 'Total' },
      { key: 'sold_by', label: 'Sold by' },
      { key: 'branch_name', label: 'Branch' },
    ];
    filename = 'veltory-sales.csv';
  } else if (type === 'movements') {
    rows = (await query(
      `select sm.created_at, p.name as product, p.sku, sm.type, sm.qty, sm.reference,
              b.name as branch_name, u.name as user_name, sm.note
       from stock_movements sm
       join products p on p.id = sm.product_id
       left join branches b on b.id = sm.branch_id
       left join users u on u.id = sm.user_id
       where sm.company_id = $1 order by sm.created_at desc limit 5000`,
      [req.user.companyId],
    )).rows;
    columns = [
      { key: 'created_at', label: 'Date', value: (r) => new Date(r.created_at).toISOString() },
      { key: 'product', label: 'Product' },
      { key: 'sku', label: 'SKU' },
      { key: 'type', label: 'Type' },
      { key: 'qty', label: 'Qty' },
      { key: 'branch_name', label: 'Branch' },
      { key: 'reference', label: 'Reference' },
      { key: 'user_name', label: 'User' },
      { key: 'note', label: 'Note' },
    ];
    filename = 'veltory-stock-movements.csv';
  } else if (type === 'incidents') {
    rows = (await query(
      `select i.created_at, p.name as product, p.sku, i.type, i.qty, i.reason,
              i.refund_amount, b.name as branch_name, u.name as user_name
       from incidents i
       left join products p on p.id = i.product_id
       left join branches b on b.id = i.branch_id
       left join users u on u.id = i.user_id
       where i.company_id = $1 order by i.created_at desc limit 5000`,
      [req.user.companyId],
    )).rows;
    columns = [
      { key: 'created_at', label: 'Date', value: (r) => new Date(r.created_at).toISOString() },
      { key: 'product', label: 'Product' },
      { key: 'sku', label: 'SKU' },
      { key: 'type', label: 'Type' },
      { key: 'qty', label: 'Qty' },
      { key: 'reason', label: 'Reason' },
      { key: 'refund_amount', label: 'Refund' },
      { key: 'branch_name', label: 'Branch' },
      { key: 'user_name', label: 'User' },
    ];
    filename = 'veltory-incidents.csv';
  } else {
    rows = (await query(
      `select p.sku, p.name, p.category, p.unit, p.stock_qty, p.reorder_level,
              p.cost_price, p.price, p.barcode, p.expiry_tracked,
              round(p.stock_qty * p.cost_price,2) as stock_value,
              round(((p.price - p.cost_price) / nullif(p.price,0)) * 100,1) as margin_pct,
              (select min(b.expiry_date) from product_batches b
                where b.product_id = p.id and b.quantity > 0) as nearest_expiry,
              s.name as supplier_name
       from products p left join suppliers s on s.id = p.supplier_id
       where p.company_id = $1 and p.is_active order by p.name`,
      [req.user.companyId],
    )).rows;
    columns = [
      { key: 'sku', label: 'SKU' },
      { key: 'name', label: 'Name' },
      { key: 'category', label: 'Category' },
      { key: 'unit', label: 'Unit' },
      { key: 'stock_qty', label: 'Stock' },
      { key: 'reorder_level', label: 'Reorder level' },
      { key: 'cost_price', label: 'Cost price' },
      { key: 'price', label: 'Selling price' },
      { key: 'margin_pct', label: 'Margin %' },
      { key: 'stock_value', label: 'Stock value' },
      { key: 'nearest_expiry', label: 'Nearest expiry' },
      { key: 'barcode', label: 'Barcode' },
      { key: 'supplier_name', label: 'Supplier' },
    ];
    filename = 'veltory-products.csv';
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(toCsv(rows, columns));
}));

export default router;
