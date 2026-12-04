import { Router } from 'express';
import { query } from '../db.js';
import { config } from '../config.js';
import { ah, HttpError } from '../utils/async.js';
import { buildWeeklyReport } from '../services/report.js';
import { sendEmail } from '../services/notify.js';

const router = Router();

/**
 * Called by a scheduler (Render Cron Job / GitHub Action / cron):
 *   curl -X POST https://api.example.com/api/jobs/weekly-report -H "x-job-secret: ..."
 */
router.post('/weekly-report', ah(async (req, res) => {
  if (req.headers['x-job-secret'] !== config.jobSecret) {
    throw new HttpError(401, 'Invalid job secret');
  }

  const companies = await query(
    `select id, name from companies
     where coalesce((settings->>'weeklyReport')::boolean, true) = true`,
  );

  const results = [];
  for (const company of companies.rows) {
    const report = await buildWeeklyReport(company.id);
    const admins = await query(
      `select name, email from users where company_id = $1 and role = 'admin' and is_active = true`,
      [company.id],
    );

    const body = [
      report.payload.narrative,
      '',
      'Restock priorities:',
      ...(report.payload.restock.length
        ? report.payload.restock.slice(0, 8).map((p) => `• ${p.name} — order ${p.suggested_qty} ${p.unit} (${p.stock_qty} left)`)
        : ['• Nothing urgent']),
      '',
      `Stock value: ${report.payload.summary.stockValue} · Low stock: ${report.payload.summary.lowStockCount} · Expiring: ${report.payload.summary.expiringCount}`,
      '',
      'Open Veltory for the full report and charts.',
    ].join('\n');

    let emailed = 0;
    for (const admin of admins.rows) {
      const result = await sendEmail({
        companyId: company.id,
        to: admin.email,
        subject: `Veltory weekly report · ${company.name}`,
        body,
      });
      if (result.status !== 'failed') emailed += 1;
    }

    results.push({ companyId: company.id, reportId: report.id, emailed });
  }

  res.json({ ok: true, companies: results.length, results });
}));

export default router;
