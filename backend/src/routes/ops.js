import { Router } from 'express';
import { z } from 'zod';
import { query, tx } from '../db.js';
import { auth, adminOnly } from '../middleware/auth.js';
import { ah, HttpError } from '../utils/async.js';
import { logActivity } from '../services/activity.js';
import { sendEmail, sendWhatsApp } from '../services/notify.js';

const router = Router();
router.use(auth);

/* ---------------- Activity history ---------------- */

router.get('/activity', ah(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 80, 300);
  const { rows } = await query(
    `select a.*, u.name as user_name, u.avatar_color
     from activity_log a left join users u on u.id = a.user_id
     where a.company_id = $1 order by a.created_at desc limit $2`,
    [req.user.companyId, limit],
  );
  res.json({ activity: rows });
}));

/* ---------------- Damaged & returned stock ---------------- */

router.get('/incidents', ah(async (req, res) => {
  const { rows } = await query(
    `select i.*, p.name as product_name, p.sku, p.unit, u.name as user_name, b.name as branch_name
     from incidents i
     left join products p on p.id = i.product_id
     left join users u on u.id = i.user_id
     left join branches b on b.id = i.branch_id
     where i.company_id = $1 order by i.created_at desc limit 200`,
    [req.user.companyId],
  );
  res.json({ incidents: rows });
}));

router.post('/incidents', ah(async (req, res) => {
  const body = z.object({
    productId: z.string().uuid(),
    type: z.enum(['damage', 'return']),
    qty: z.coerce.number().int().positive(),
    reason: z.string().trim().max(300).optional().nullable(),
    refundAmount: z.coerce.number().min(0).default(0),
  }).parse(req.body);

  const incident = await tx(async (client) => {
    const productRes = await client.query(
      'select * from products where id = $1 and company_id = $2 for update',
      [body.productId, req.user.companyId],
    );
    if (!productRes.rowCount) throw new HttpError(404, 'Product not found');
    const product = productRes.rows[0];
    if (body.type === 'damage' && product.stock_qty < body.qty) {
      throw new HttpError(400, `Only ${product.stock_qty} ${product.unit} available to write off`);
    }

    const delta = body.type === 'damage' ? -body.qty : body.qty;
    await client.query(
      'update products set stock_qty = stock_qty + $1, updated_at = now() where id = $2',
      [delta, product.id],
    );

    const branchId = req.user.branchId || null;

    if (delta < 0) {
      let remaining = body.qty;
      const batches = await client.query(
        `select * from product_batches where product_id = $1 and quantity > 0
         order by expiry_date nulls last, received_at for update`,
        [product.id],
      );
      for (const batch of batches.rows) {
        if (remaining <= 0) break;
        const take = Math.min(batch.quantity, remaining);
        await client.query('update product_batches set quantity = quantity - $1 where id = $2', [take, batch.id]);
        remaining -= take;
      }
    } else {
      await client.query(
        `insert into product_batches (company_id, product_id, branch_id, batch_no, quantity, expiry_date)
         values ($1,$2,$3,$4,$5,null)`,
        [req.user.companyId, product.id, branchId, `RET-${Date.now().toString(36).toUpperCase()}`, body.qty],
      );
    }

    await client.query(
      `insert into stock_movements (company_id, product_id, branch_id, type, qty, reference, note, user_id)
       values ($1,$2,$3,$4,$5,'INCIDENT',$6,$7)`,
      [req.user.companyId, product.id, branchId, body.type, delta, body.reason || null, req.user.id],
    );

    const row = (await client.query(
      `insert into incidents (company_id, product_id, branch_id, type, qty, reason, refund_amount, user_id)
       values ($1,$2,$3,$4,$5,$6,$7,$8) returning *`,
      [req.user.companyId, product.id, branchId, body.type, body.qty, body.reason || null, body.refundAmount, req.user.id],
    )).rows[0];

    await logActivity(client, {
      companyId: req.user.companyId,
      userId: req.user.id,
      action: `incident.${body.type}`,
      entity: 'product',
      entityId: product.id,
      meta: { name: product.name, qty: body.qty, refund: body.refundAmount },
    });

    return row;
  });

  res.status(201).json({ incident });
}));

/* ---------------- Notification outbox ---------------- */

router.get('/notifications', ah(async (req, res) => {
  const { rows } = await query(
    `select * from notifications where company_id = $1 order by created_at desc limit 60`,
    [req.user.companyId],
  );
  res.json({ notifications: rows });
}));

router.post('/notifications/send', adminOnly, ah(async (req, res) => {
  const body = z.object({
    channel: z.enum(['email', 'whatsapp']),
    to: z.string().trim().min(3).max(160),
    subject: z.string().trim().max(160).optional(),
    message: z.string().trim().min(1).max(2000),
  }).parse(req.body);

  const result = body.channel === 'email'
    ? await sendEmail({ companyId: req.user.companyId, to: body.to, subject: body.subject, body: body.message })
    : await sendWhatsApp({ companyId: req.user.companyId, to: body.to, body: body.message });

  await logActivity(query, {
    companyId: req.user.companyId,
    userId: req.user.id,
    action: 'notification.sent',
    entity: 'notification',
    meta: { channel: body.channel, to: body.to, status: result.status },
  });

  res.status(201).json({ result });
}));

export default router;
