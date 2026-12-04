import { Router } from 'express';
import { z } from 'zod';
import { query, tx } from '../db.js';
import { auth, adminOnly } from '../middleware/auth.js';
import { ah, HttpError } from '../utils/async.js';
import { logActivity } from '../services/activity.js';

const router = Router();
router.use(auth);

router.get('/', ah(async (req, res) => {
  const { rows } = await query(
    `select b.*,
       (select coalesce(sum(pb.quantity),0)::int from product_batches pb where pb.branch_id = b.id) as units,
       (select count(distinct pb.product_id)::int from product_batches pb where pb.branch_id = b.id and pb.quantity > 0) as products,
       (select count(*)::int from users u where u.branch_id = b.id and u.is_active) as staff
     from branches b where b.company_id = $1
     order by b.is_default desc, b.name`,
    [req.user.companyId],
  );
  res.json({ branches: rows });
}));

router.post('/', adminOnly, ah(async (req, res) => {
  const body = z.object({
    name: z.string().trim().min(2).max(80),
    address: z.string().trim().max(200).optional().nullable(),
    phone: z.string().trim().max(30).optional().nullable(),
  }).parse(req.body);

  const { rows } = await query(
    `insert into branches (company_id, name, address, phone) values ($1,$2,$3,$4) returning *`,
    [req.user.companyId, body.name, body.address || null, body.phone || null],
  );
  await logActivity(query, {
    companyId: req.user.companyId,
    userId: req.user.id,
    action: 'branch.created',
    entity: 'branch',
    entityId: rows[0].id,
    meta: { name: body.name },
  });
  res.status(201).json({ branch: rows[0] });
}));

router.patch('/:id', adminOnly, ah(async (req, res) => {
  const body = z.object({
    name: z.string().trim().min(2).max(80).optional(),
    address: z.string().trim().max(200).optional().nullable(),
    phone: z.string().trim().max(30).optional().nullable(),
  }).parse(req.body);

  const { rows } = await query(
    `update branches set
       name = coalesce($3, name),
       address = coalesce($4, address),
       phone = coalesce($5, phone)
     where id = $1 and company_id = $2 returning *`,
    [req.params.id, req.user.companyId, body.name || null, body.address ?? null, body.phone ?? null],
  );
  if (!rows.length) throw new HttpError(404, 'Branch not found');
  res.json({ branch: rows[0] });
}));

export default router;

/* ================= Stock transfers ================= */

export const transferRouter = Router();
transferRouter.use(auth);

transferRouter.get('/', ah(async (req, res) => {
  const { rows } = await query(
    `select t.*, fb.name as from_branch_name, tb.name as to_branch_name, u.name as created_by_name,
       (select coalesce(sum(qty),0)::int from transfer_items ti where ti.transfer_id = t.id) as total_qty,
       (select count(*)::int from transfer_items ti where ti.transfer_id = t.id) as item_count
     from transfers t
     left join branches fb on fb.id = t.from_branch
     left join branches tb on tb.id = t.to_branch
     left join users u on u.id = t.created_by
     where t.company_id = $1 order by t.created_at desc limit 100`,
    [req.user.companyId],
  );
  res.json({ transfers: rows });
}));

transferRouter.get('/:id', ah(async (req, res) => {
  const t = await query(
    `select t.*, fb.name as from_branch_name, tb.name as to_branch_name
     from transfers t left join branches fb on fb.id = t.from_branch
     left join branches tb on tb.id = t.to_branch
     where t.id = $1 and t.company_id = $2`,
    [req.params.id, req.user.companyId],
  );
  if (!t.rowCount) throw new HttpError(404, 'Transfer not found');
  const items = await query(
    `select ti.*, p.name, p.sku, p.unit from transfer_items ti
     left join products p on p.id = ti.product_id where ti.transfer_id = $1`,
    [req.params.id],
  );
  res.json({ transfer: t.rows[0], items: items.rows });
}));

transferRouter.post('/', ah(async (req, res) => {
  const body = z.object({
    fromBranch: z.string().uuid(),
    toBranch: z.string().uuid(),
    note: z.string().trim().max(300).optional().nullable(),
    items: z.array(z.object({
      productId: z.string().uuid(),
      qty: z.coerce.number().int().positive(),
    })).min(1),
  }).parse(req.body);

  if (body.fromBranch === body.toBranch) throw new HttpError(400, 'Choose two different branches');

  const result = await tx(async (client) => {
    const branches = await client.query(
      'select id from branches where company_id = $1 and id = any($2::uuid[])',
      [req.user.companyId, [body.fromBranch, body.toBranch]],
    );
    if (branches.rowCount !== 2) throw new HttpError(400, 'Invalid branch selection');

    const transfer = (await client.query(
      `insert into transfers (company_id, from_branch, to_branch, note, created_by)
       values ($1,$2,$3,$4,$5) returning *`,
      [req.user.companyId, body.fromBranch, body.toBranch, body.note || null, req.user.id],
    )).rows[0];

    for (const item of body.items) {
      await client.query(
        'insert into transfer_items (transfer_id, product_id, qty) values ($1,$2,$3)',
        [transfer.id, item.productId, item.qty],
      );
    }

    await logActivity(client, {
      companyId: req.user.companyId,
      userId: req.user.id,
      action: 'transfer.created',
      entity: 'transfer',
      entityId: transfer.id,
      meta: { items: body.items.length },
    });

    return transfer;
  });

  res.status(201).json({ transfer: result });
}));

transferRouter.patch('/:id/complete', ah(async (req, res) => {
  const result = await tx(async (client) => {
    const tRes = await client.query(
      'select * from transfers where id = $1 and company_id = $2 for update',
      [req.params.id, req.user.companyId],
    );
    if (!tRes.rowCount) throw new HttpError(404, 'Transfer not found');
    const transfer = tRes.rows[0];
    if (transfer.status !== 'pending') throw new HttpError(400, `This transfer is already ${transfer.status}`);

    const items = await client.query('select * from transfer_items where transfer_id = $1', [transfer.id]);

    for (const item of items.rows) {
      const available = await client.query(
        `select coalesce(sum(quantity),0)::int as qty from product_batches
         where product_id = $1 and branch_id = $2 and quantity > 0`,
        [item.product_id, transfer.from_branch],
      );
      if (available.rows[0].qty < item.qty) {
        throw new HttpError(400, 'Not enough stock at the source branch for one of the items');
      }

      let remaining = item.qty;
      const batches = await client.query(
        `select * from product_batches
         where product_id = $1 and branch_id = $2 and quantity > 0
         order by expiry_date nulls last, received_at for update`,
        [item.product_id, transfer.from_branch],
      );

      for (const batch of batches.rows) {
        if (remaining <= 0) break;
        const take = Math.min(batch.quantity, remaining);
        await client.query('update product_batches set quantity = quantity - $1 where id = $2', [take, batch.id]);
        await client.query(
          `insert into product_batches (company_id, product_id, branch_id, batch_no, quantity, expiry_date)
           values ($1,$2,$3,$4,$5,$6)`,
          [req.user.companyId, item.product_id, transfer.to_branch,
            `${batch.batch_no || 'TRF'}-T${transfer.id.slice(0, 4)}`, take, batch.expiry_date],
        );
        remaining -= take;
      }

      await client.query(
        `insert into stock_movements (company_id, product_id, branch_id, type, qty, reference, note, user_id)
         values ($1,$2,$3,'transfer_out',$4,$5,'Stock transfer out',$6)`,
        [req.user.companyId, item.product_id, transfer.from_branch, -item.qty, transfer.id, req.user.id],
      );
      await client.query(
        `insert into stock_movements (company_id, product_id, branch_id, type, qty, reference, note, user_id)
         values ($1,$2,$3,'transfer_in',$4,$5,'Stock transfer in',$6)`,
        [req.user.companyId, item.product_id, transfer.to_branch, item.qty, transfer.id, req.user.id],
      );
    }

    await client.query(`update transfers set status = 'completed' where id = $1`, [transfer.id]);
    await logActivity(client, {
      companyId: req.user.companyId,
      userId: req.user.id,
      action: 'transfer.completed',
      entity: 'transfer',
      entityId: transfer.id,
      meta: { items: items.rowCount },
    });

    return { ...transfer, status: 'completed' };
  });

  res.json({ transfer: result });
}));

transferRouter.patch('/:id/cancel', adminOnly, ah(async (req, res) => {
  const { rows } = await query(
    `update transfers set status = 'cancelled'
     where id = $1 and company_id = $2 and status = 'pending' returning *`,
    [req.params.id, req.user.companyId],
  );
  if (!rows.length) throw new HttpError(404, 'Pending transfer not found');
  res.json({ transfer: rows[0] });
}));
