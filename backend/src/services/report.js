import { query } from '../db.js';
import { getSnapshot } from './snapshot.js';
import { generateWeeklyNarrative } from './ai.js';

export async function buildWeeklyReport(companyId) {
  const companyRes = await query('select * from companies where id = $1', [companyId]);
  const company = companyRes.rows[0];
  if (!company) throw new Error('Company not found');
  const currency = company.currency || 'BDT';

  const [snapshot, thisWeekRes, lastWeekRes] = await Promise.all([
    getSnapshot(companyId),
    query(
      `select coalesce(sum(s.total),0) as revenue, count(*)::int as orders,
              coalesce(sum((select sum((si.unit_price - si.unit_cost) * si.qty) from sale_items si where si.sale_id = s.id)),0) as profit,
              coalesce(sum((select sum(si.qty) from sale_items si where si.sale_id = s.id)),0)::int as units
       from sales s where s.company_id = $1 and s.created_at >= current_date - 7`,
      [companyId],
    ),
    query(
      `select coalesce(sum(s.total),0) as revenue, count(*)::int as orders
       from sales s where s.company_id = $1
         and s.created_at >= current_date - 14 and s.created_at < current_date - 7`,
      [companyId],
    ),
  ]);

  const thisWeek = thisWeekRes.rows[0];
  const lastWeek = lastWeekRes.rows[0];
  const changePct = Number(lastWeek.revenue) > 0
    ? Math.round(((Number(thisWeek.revenue) - Number(lastWeek.revenue)) / Number(lastWeek.revenue)) * 1000) / 10
    : null;

  const narrative = await generateWeeklyNarrative({ company, snapshot, thisWeek, lastWeek, currency });

  const payload = {
    currency,
    period: { start: new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10), end: new Date().toISOString().slice(0, 10) },
    narrative,
    summary: {
      revenue: Number(thisWeek.revenue),
      profit: Number(thisWeek.profit),
      orders: thisWeek.orders,
      units: thisWeek.units,
      changePct,
      stockValue: Number(snapshot.totals.stock_value),
      lowStockCount: snapshot.totals.low_stock_count,
      expiringCount: snapshot.totals.expiring_count,
      deadStockValue: Number(snapshot.totals.dead_stock_value),
    },
    topProducts: snapshot.topProducts,
    restock: snapshot.lowStock,
    expiring: snapshot.expiring,
    deadStock: snapshot.deadStock,
  };

  const inserted = await query(
    `insert into reports (company_id, kind, period_start, period_end, payload)
     values ($1,'weekly',current_date - 7,current_date,$2) returning *`,
    [companyId, JSON.stringify(payload)],
  );

  return inserted.rows[0];
}
