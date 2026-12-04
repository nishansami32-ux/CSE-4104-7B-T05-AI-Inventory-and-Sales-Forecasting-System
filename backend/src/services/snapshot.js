import { query } from '../db.js';

const money = (n) => Math.round((Number(n) || 0) * 100) / 100;

/** A compact, AI-friendly picture of the business. */
export async function getSnapshot(companyId) {
  const [totals, products, lowStock, expiring, topProducts, deadStock] = await Promise.all([
    query(
      `select
         (select count(*)::int from products where company_id = $1 and is_active) as product_count,
         (select coalesce(sum(stock_qty * cost_price),0) from products where company_id = $1 and is_active) as stock_value,
         (select coalesce(sum(stock_qty * price),0) from products where company_id = $1 and is_active) as retail_value,
         (select count(*)::int from products where company_id = $1 and is_active and stock_qty <= reorder_level) as low_stock_count,
         (select coalesce(sum(total),0) from sales where company_id = $1 and created_at >= current_date - 30) as revenue_30d,
         (select coalesce(sum((si.unit_price - si.unit_cost) * si.qty),0)
            from sale_items si join sales s on s.id = si.sale_id
           where s.company_id = $1 and s.created_at >= current_date - 30) as profit_30d,
         (select count(*)::int from sales where company_id = $1 and created_at >= current_date - 30) as orders_30d,
         (select coalesce(sum(si.qty),0)::int
            from sale_items si join sales s on s.id = si.sale_id
           where s.company_id = $1 and s.created_at >= current_date - 30) as units_30d,
         (select count(*)::int from product_batches b join products p on p.id = b.product_id
           where b.company_id = $1 and b.quantity > 0 and b.expiry_date is not null
             and b.expiry_date <= current_date + 30) as expiring_count,
         (select coalesce(sum(p.stock_qty * p.cost_price),0) from products p
           where p.company_id = $1 and p.stock_qty > 0
             and not exists (select 1 from sale_items si join sales s on s.id = si.sale_id
                             where si.product_id = p.id and s.created_at >= current_date - 60)) as dead_stock_value`,
      [companyId],
    ),
    query(
      `select p.id, p.name, p.sku, p.category, p.stock_qty, p.reorder_level, p.unit,
              p.cost_price, p.price, p.expiry_tracked,
              round(((p.price - p.cost_price) / nullif(p.price, 0)) * 100, 1) as margin_pct,
              (select min(b.expiry_date) from product_batches b
                where b.product_id = p.id and b.quantity > 0) as nearest_expiry
       from products p where p.company_id = $1 and p.is_active
       order by p.name limit 150`,
      [companyId],
    ),
    query(
      `select id, name, sku, stock_qty, reorder_level, unit, cost_price,
              greatest(reorder_level * 2 - stock_qty, 5) as suggested_qty
       from products where company_id = $1 and is_active and stock_qty <= reorder_level
       order by (stock_qty::float / greatest(reorder_level, 1)) asc limit 12`,
      [companyId],
    ),
    query(
      `select b.id, b.batch_no, b.quantity, b.expiry_date,
              (b.expiry_date - current_date) as days_left,
              p.id as product_id, p.name, p.sku, p.price, p.cost_price, p.category
       from product_batches b join products p on p.id = b.product_id
       where b.company_id = $1 and b.quantity > 0 and b.expiry_date is not null
         and b.expiry_date <= current_date + 30
       order by b.expiry_date asc limit 20`,
      [companyId],
    ),
    query(
      `select si.name_snapshot as name, sum(si.qty)::int as units,
              round(sum(si.line_total),2) as revenue,
              round(sum((si.unit_price - si.unit_cost) * si.qty),2) as profit
       from sale_items si join sales s on s.id = si.sale_id
       where s.company_id = $1 and s.created_at >= current_date - 30
       group by si.name_snapshot order by revenue desc limit 8`,
      [companyId],
    ),
    query(
      `select p.id, p.name, p.sku, p.stock_qty, p.cost_price,
              round(p.stock_qty * p.cost_price, 2) as capital,
              (select max(s.created_at) from sale_items si join sales s on s.id = si.sale_id
                where si.product_id = p.id) as last_sold
       from products p
       where p.company_id = $1 and p.stock_qty > 0
         and not exists (select 1 from sale_items si join sales s on s.id = si.sale_id
                         where si.product_id = p.id and s.created_at >= current_date - 60)
       order by capital desc limit 12`,
      [companyId],
    ),
  ]);

  return {
    totals: totals.rows[0],
    products: products.rows,
    lowStock: lowStock.rows,
    expiring: expiring.rows,
    topProducts: topProducts.rows,
    deadStock: deadStock.rows,
    generatedAt: new Date().toISOString(),
  };
}

export const formatMoney = (value, currency = 'BDT') =>
  `${currency} ${money(value).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

export function discountForDays(daysLeft) {
  if (daysLeft <= 2) return 40;
  if (daysLeft <= 5) return 30;
  if (daysLeft <= 10) return 20;
  if (daysLeft <= 20) return 12;
  return 8;
}
