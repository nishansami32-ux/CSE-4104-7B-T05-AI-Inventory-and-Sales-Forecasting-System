import { Router } from 'express';
import { query } from '../db.js';
import { auth } from '../middleware/auth.js';
import { ah } from '../utils/async.js';
import { getSnapshot, formatMoney, discountForDays } from '../services/snapshot.js';
import { forecastProduct, totalForecast } from '../services/forecast.js';
import { answerQuestion } from '../services/ai.js';
import { z } from 'zod';

const router = Router();
router.use(auth);

router.post('/chat', ah(async (req, res) => {
  const body = z.object({ message: z.string().trim().min(1).max(1000) }).parse(req.body);
  const company = await query('select currency from companies where id = $1', [req.user.companyId]);
  const result = await answerQuestion({
    companyId: req.user.companyId,
    message: body.message,
    currency: company.rows[0]?.currency || 'BDT',
  });
  res.json({
    answer: result.answer,
    source: result.source,
    suggestions: [
      'What should I reorder this week?',
      'Which products expire soon?',
      'What are my top sellers?',
      'How much capital is stuck in dead stock?',
    ],
  });
}));

router.get('/insights', ah(async (req, res) => {
  const snapshot = await getSnapshot(req.user.companyId);
  const currency = (await query('select currency from companies where id = $1', [req.user.companyId])).rows[0]?.currency || 'BDT';

  const expiring = snapshot.expiring.map((b) => ({
    ...b,
    suggested_discount: discountForDays(b.days_left),
    potential_recovery: Math.round(b.price * b.quantity * (1 - discountForDays(b.days_left) / 100) * 100) / 100,
  }));

  const margins = snapshot.products
    .filter((p) => p.margin_pct != null)
    .sort((a, b) => b.margin_pct - a.margin_pct);

  const actions = [];
  if (snapshot.lowStock.length) {
    actions.push(`Restock ${snapshot.lowStock.slice(0, 3).map((p) => p.name).join(', ')} before the weekend.`);
  }
  if (expiring.length) {
    actions.push(`Apply ${expiring[0].suggested_discount}% off ${expiring[0].name} — ${expiring[0].quantity} units expire in ${expiring[0].days_left} days.`);
  }
  if (snapshot.deadStock.length) {
    actions.push(`Clear ${snapshot.deadStock[0].name}: ${formatMoney(snapshot.deadStock[0].capital, currency)} tied up with no sales in 60 days.`);
  }
  if (margins.length) {
    actions.push(`Push ${margins[0].name} — your best margin at ${margins[0].margin_pct}%.`);
  }

  res.json({
    currency,
    kpis: snapshot.totals,
    expiring,
    lowStock: snapshot.lowStock,
    deadStock: snapshot.deadStock,
    topProducts: snapshot.topProducts,
    margins: { best: margins.slice(0, 3), worst: margins.slice(-3).reverse() },
    actions,
  });
}));

router.get('/forecast/:productId', ah(async (req, res) => {
  const horizon = Math.min(Math.max(Number(req.query.horizon) || 14, 7), 60);
  const productRes = await query(
    'select * from products where id = $1 and company_id = $2',
    [req.params.productId, req.user.companyId],
  );
  if (!productRes.rowCount) return res.status(404).json({ error: 'Product not found' });
  const product = productRes.rows[0];

  const result = await forecastProduct(req.user.companyId, product.id, horizon);
  const demand = totalForecast(result.forecast);
  const suggestedQty = Math.max(0, Math.ceil(demand + product.reorder_level - product.stock_qty));

  res.json({
    product: {
      id: product.id,
      name: product.name,
      sku: product.sku,
      stockQty: product.stock_qty,
      reorderLevel: product.reorder_level,
      unit: product.unit,
    },
    horizon,
    history: result.history,
    forecast: result.forecast,
    method: result.method,
    source: result.source,
    projectedDemand: demand,
    suggestedQty,
  });
}));

export default router;
