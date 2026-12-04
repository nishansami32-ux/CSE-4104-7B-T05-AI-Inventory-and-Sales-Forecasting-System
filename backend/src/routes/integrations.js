import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { query } from '../db.js';
import { auth, adminOnly } from '../middleware/auth.js';
import { ah, HttpError } from '../utils/async.js';
import { createSale } from '../services/sales.js';
import { logActivity } from '../services/activity.js';

const router = Router();
router.use(auth);

const withWebhookUrl = (req, integration) => ({
  ...integration,
  webhook_url: `${req.protocol}://${req.get('host')}/api/webhooks/orders/${integration.api_key}`,
});

router.get('/', ah(async (req, res) => {
  const { rows } = await query(
    'select * from integrations where company_id = $1 order by created_at desc',
    [req.user.companyId],
  );
  res.json({ integrations: rows.map((row) => withWebhookUrl(req, row)) });
}));

router.post('/', adminOnly, ah(async (req, res) => {
  const body = z.object({
    name: z.string().trim().min(2).max(80),
    channel: z.enum(['shopify', 'woocommerce', 'custom']).default('custom'),
  }).parse(req.body);

  const apiKey = `vt_live_${crypto.randomBytes(18).toString('hex')}`;
  const { rows } = await query(
    `insert into integrations (company_id, name, channel, api_key)
     values ($1,$2,$3,$4) returning *`,
    [req.user.companyId, body.name, body.channel, apiKey],
  );

  await logActivity(query, {
    companyId: req.user.companyId,
    userId: req.user.id,
    action: 'integration.created',
    entity: 'integration',
    entityId: rows[0].id,
    meta: { name: body.name, channel: body.channel },
  });

  res.status(201).json({ integration: withWebhookUrl(req, rows[0]) });
}));

router.patch('/:id', adminOnly, ah(async (req, res) => {
  const body = z.object({ isActive: z.boolean() }).parse(req.body);
  const { rows } = await query(
    `update integrations set is_active = $3 where id = $1 and company_id = $2 returning *`,
    [req.params.id, req.user.companyId, body.isActive],
  );
  if (!rows.length) throw new HttpError(404, 'Integration not found');
  res.json({ integration: withWebhookUrl(req, rows[0]) });
}));

router.delete('/:id', adminOnly, ah(async (req, res) => {
  const { rowCount } = await query(
    'delete from integrations where id = $1 and company_id = $2',
    [req.params.id, req.user.companyId],
  );
  if (!rowCount) throw new HttpError(404, 'Integration not found');
  res.json({ ok: true });
}));

export default router;

/* ================= Public storefront webhook ================= */

export const webhookRouter = Router();

webhookRouter.post('/orders/:apiKey', ah(async (req, res) => {
  const { rows } = await query(
    'select * from integrations where api_key = $1 and is_active = true',
    [req.params.apiKey],
  );
  if (!rows.length) throw new HttpError(401, 'Invalid or inactive storefront key');
  const integration = rows[0];

  const body = z.object({
    externalId: z.string().trim().max(120).optional().nullable(),
    items: z.array(z.object({
      sku: z.string().trim().min(1).max(80),
      qty: z.coerce.number().int().positive(),
      price: z.coerce.number().min(0).optional().nullable(),
    })).min(1),
    customer: z.object({
      name: z.string().trim().max(120).optional(),
      phone: z.string().trim().max(30).optional(),
    }).optional(),
    discount: z.coerce.number().min(0).default(0),
    paymentMethod: z.string().trim().max(30).default('online'),
  }).parse(req.body);

  const items = [];
  const missing = [];
  for (const line of body.items) {
    const product = await query(
      `select * from products
       where company_id = $1 and is_active = true
         and (lower(sku) = lower($2) or barcode = $2)
       limit 1`,
      [integration.company_id, line.sku],
    );
    if (!product.rowCount) {
      missing.push(line.sku);
      continue;
    }
    items.push({
      productId: product.rows[0].id,
      qty: line.qty,
      price: line.price ?? product.rows[0].price,
    });
  }

  if (missing.length) {
    throw new HttpError(400, `Unknown SKU(s): ${missing.join(', ')}. Create them in Veltory first.`);
  }

  const branch = await query(
    'select id from branches where company_id = $1 order by is_default desc, created_at limit 1',
    [integration.company_id],
  );

  const result = await createSale({
    companyId: integration.company_id,
    branchId: branch.rows[0]?.id || null,
    userId: null,
    items,
    discount: body.discount,
    paymentMethod: body.paymentMethod,
    customerName: body.customer?.name || 'Online customer',
    customerPhone: body.customer?.phone || null,
    channel: 'online',
    clientRef: body.externalId ? `ext:${integration.id}:${body.externalId}` : null,
    note: `Storefront: ${integration.name}`,
  });

  await query('update integrations set last_sync_at = now() where id = $1', [integration.id]);
  await logActivity(query, {
    companyId: integration.company_id,
    userId: null,
    action: 'webhook.sale',
    entity: 'sale',
    entityId: result.sale.id,
    meta: { integration: integration.name, externalId: body.externalId || null, duplicate: result.duplicate },
  });

  res.status(201).json({
    ok: true,
    duplicate: result.duplicate,
    invoiceNo: result.sale.invoice_no,
    total: result.sale.total,
    saleId: result.sale.id,
  });
}));
