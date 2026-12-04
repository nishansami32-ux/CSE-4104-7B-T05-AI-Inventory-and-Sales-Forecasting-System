import { query } from '../db.js';
import { config } from '../config.js';

const dayKey = (d) => new Date(d).toISOString().slice(0, 10);

function buildSeries(rows, days) {
  const byDay = new Map(rows.map((r) => [dayKey(r.d), Number(r.qty)]));
  const series = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const date = new Date();
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCDate(date.getUTCDate() - i);
    const key = dayKey(date);
    series.push({ date: key, value: byDay.get(key) || 0 });
  }
  return series;
}

/** Daily units sold for a product over the last `days` days. */
export async function productSalesSeries(companyId, productId, days = 90) {
  const rows = await query(
    `select date_trunc('day', sm.created_at)::date as d, sum(-sm.qty)::int as qty
     from stock_movements sm
     where sm.company_id = $1 and sm.product_id = $2 and sm.type = 'sale'
       and sm.created_at >= current_date - ($3::int * interval '1 day')
     group by 1 order by 1`,
    [companyId, productId, days],
  );
  return buildSeries(rows.rows, days);
}

/** Simple weighted moving average with weekday seasonality — always available. */
function fallbackForecast(history, horizon) {
  const values = history.map((p) => p.value);
  const recent = values.slice(-14);
  const mean = recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length : 0;
  const last7 = values.slice(-7);
  const prev7 = values.slice(-14, -7);
  const trend = last7.length && prev7.length
    ? (last7.reduce((a, b) => a + b, 0) - prev7.reduce((a, b) => a + b, 0)) / 7
    : 0;

  const weekdayAvg = new Map();
  history.forEach((point, idx) => {
    const weekday = new Date(`${point.date}T00:00:00Z`).getUTCDay();
    const bucket = weekdayAvg.get(weekday) || { sum: 0, count: 0 };
    bucket.sum += point.value;
    bucket.count += 1;
    weekdayAvg.set(weekday, bucket);
  });
  const globalMean = values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;

  const forecast = [];
  for (let i = 1; i <= horizon; i += 1) {
    const date = new Date();
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCDate(date.getUTCDate() + i);
    const bucket = weekdayAvg.get(date.getUTCDay());
    const seasonal = bucket && bucket.count >= 2 && globalMean > 0 ? bucket.sum / bucket.count / globalMean : 1;
    const raw = (mean + trend * i * 0.35) * seasonal;
    forecast.push({ date: dayKey(date), value: Math.max(0, Math.round(raw * 10) / 10) });
  }
  return forecast;
}

/**
 * Ask the Python service (Holt-Winters / Prophet) for a forecast.
 * Falls back to the local model so the product never breaks.
 */
export async function forecastProduct(companyId, productId, horizon = 14) {
  const history = await productSalesSeries(companyId, productId, 90);

  try {
    const res = await fetch(`${config.forecastUrl}/forecast`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        series: history.map((p) => ({ date: p.date, value: p.value })),
        horizon,
      }),
      signal: AbortSignal.timeout(4500),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.forecast) && data.forecast.length) {
        return { history, forecast: data.forecast, method: data.method || 'holt-winters', source: 'python-service' };
      }
    }
  } catch {
    // service offline — use the local model
  }

  return {
    history,
    forecast: fallbackForecast(history, horizon),
    method: 'seasonal-moving-average',
    source: 'local-fallback',
  };
}

export function totalForecast(forecast) {
  return Math.round(forecast.reduce((sum, p) => sum + p.value, 0));
}
