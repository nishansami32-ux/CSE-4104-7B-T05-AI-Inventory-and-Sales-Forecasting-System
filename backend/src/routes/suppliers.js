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
    `select s.*,
       (select count(*)::int from products p where p.supplier_id = s.id and p.is_active) as products,
       (select count(*)::int from products p where p.supplier_id = s.id and p.is_active
          and p.stock_qty <= p.reorder_level) as low_stock
     from suppliers s where s.company_id = $1 order by s.name`,
    [req.user.companyId],
  );
  res.json({ suppliers: rows });
}));

router.post('/', adminOnly, ah(async (req, res) => {
  const body = z.object({
    name: z.string().trim().min(2).max(120),
    contactName: z.string().trim().max(80).optional().nullable(),
    email: z.string().trim().email().optional().nullable().or(z.literal('')),
    phone: z.string().trim().max(30).optional().nullable(),
    whatsapp: z.string().trim().max(30).optional().nullable(),
    address: z.string().trim().max(200).optional().nullable(),
    leadTimeDays: z.coerce.number().int().min(0).max(120).default(3),
    notes: z.string().trim().max(400).optional().nullable(),
  }).parse(req.body);

  const { rows } = await query(
    `insert into suppliers (company_id, name, contact_name, email, phone, whatsapp, address, lead_time_days, notes)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning *`,
    [req.user.companyId, body.name, body.contactName || null, body.email || null, body.phone || null,
      body.whatsapp || null, body.address || null, body.leadTimeDays, body.notes || null],
  );

  await logActivity(query, {
    companyId: req.user.companyId,
    userId: req.user.id,
    action: 'supplier.created',
    entity: 'supplier',
    entityId: rows[0].id,
    meta: { name: body.name },
  });

  res.status(201).json({ supplier: rows[0] });
}));

router.patch('/:id', adminOnly, ah(async (req, res) => {
  const body = z.object({
    name: z.string().trim().min(2).max(120).optional(),
    contactName: z.string().trim().max(80).optional().nullable(),
    email: z.string().trim().email().optional().nullable().or(z.literal('')),
    phone: z.string().trim().max(30).optional().nullable(),
    whatsapp: z.string().trim().max(30).optional().nullable(),
    address: z.string().trim().max(200).optional().nullable(),
    leadTimeDays: z.coerce.number().int().min(0).max(120).optional(),
    notes: z.string().trim().max(400).optional().nullable(),
  }).parse(req.body);

  const { rows } = await query(
    `update suppliers set
       name = coalesce($3, name),
       contact_name = coalesce($4, contact_name),
       email = coalesce($5, email),
       phone = coalesce($6, phone),
       whatsapp = coalesce($7, whatsapp),
       address = coalesce($8, address),
       lead_time_days = coalesce($9, lead_time_days),
       notes = coalesce($10, notes)
     where id = $1 and company_id = $2 returning *`,
    [req.params.id, req.user.companyId, body.name || null, body.contactName ?? null, body.email || null,
      body.phone ?? null, body.whatsapp ?? null, body.address ?? null, body.leadTimeDays ?? null, body.notes ?? null],
  );
  if (!rows.length) throw new HttpError(404, 'Supplier not found');
  res.json({ supplier: rows[0] });
}));

router.delete('/:id', adminOnly, ah(async (req, res) => {
  const { rowCount } = await query(
    'delete from suppliers where id = $1 and company_id = $2',
    [req.params.id, req.user.companyId],
  );
  if (!rowCount) throw new HttpError(404, 'Supplier not found');
  res.json({ ok: true });
}));

/** Low-stock products grouped with a sensible reorder quantity. */
router.get('/reorder/suggestions', ah(async (req, res) => {
  const { rows } = await query(
    `select p.id, p.name, p.sku, p.stock_qty, p.reorder_level, p.cost_price, p.unit,
            s.id as supplier_id, s.name as supplier_name, s.whatsapp, s.lead_time_days,
            greatest(p.reorder_level * 2 - p.stock_qty, 5) as suggested_qty
     from products p left join suppliers s on s.id = p.supplier_id
     where p.company_id = $1 and p.is_active = true and p.stock_qty <= p.reorder_level
     order by (p.stock_qty::float / greatest(p.reorder_level, 1)) asc
     limit 100`,
    [req.user.companyId],
  );
  res.json({ suggestions: rows });
}));

/* ---------------- Purchase orders ---------------- */

router.get('/purchase-orders/list', ah(async (req, res) => {
  const { rows } = await query(
    `select po.*, s.name as supplier_name, b.name as branch_name,
       (select count(*)::int from purchase_order_items i where i.po_id = po.id) as item_count
     from purchase_orders po
     left join suppliers s on s.id = po.supplier_id
     left join branches b on b.id = po.branch_id
     where po.company_id = $1 order by po.created_at desc limit 100`,
    [req.user.companyId],
  );
  res.json({ purchaseOrders: rows });
}));

router.get('/purchase-orders/:id', ah(async (req, res) => {
  const po = await query(
    `select po.*, s.name as supplier_name from purchase_orders po
     left join suppliers s on s.id = po.supplier_id
     where po.id = $1 and po.company_id = $2`,
    [req.params.id, req.user.companyId],
  );
  if (!po.rowCount) throw new HttpError(404, 'Purchase order not found');
  const items = await query(
    `select i.*, p.name, p.sku, p.unit from purchase_order_items i
     left join products p on p.id = i.product_id where i.po_id = $1`,
    [req.params.id],
  );
  res.json({ purchaseOrder: po.rows[0], items: items.rows });
}));

router.post('/purchase-orders', adminOnly, ah(async (req, res) => {
  const body = z.object({
    supplierId: z.string().uuid().nullable().optional(),
    branchId: z.string().uuid().nullable().optional(),
    expectedDate: z.string().optional().nullable(),
    notes: z.string().trim().max(400).optional().nullable(),
    items: z.array(z.object({
      productId: z.string().uuid(),
      qty: z.coerce.number().int().positive(),
      unitCost: z.coerce.number().min(0).optional(),
    })).min(1),
  }).parse(req.body);

  const result = await tx(async (client) => {
    const count = await client.query(
      'select count(*)::int as n from purchase_orders where company_id = $1',
      [req.user.companyId],
    );
    const poNo = `PO-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${String(count.rows[0].n + 1).padStart(3, '0')}`;

    let total = 0;
    for (const item of body.items) {
      if (item.unitCost === undefined) {
        const p = await client.query('select cost_price from products where id = $1 and company_id = $2',
          [item.productId, req.user.companyId]);
        total += (p.rows[0]?.cost_price || 0) * item.qty;
      } else {
        total += item.unitCost * item.qty;
      }
    }

    const po = (await client.query(
      `insert into purchase_orders (company_id, supplier_id, branch_id, po_no, expected_date, total, notes, created_by)
       values ($1,$2,$3,$4,$5,$6,$7,$8) returning *`,
      [req.user.companyId, body.supplierId || null, body.branchId || req.user.branchId || null,
        poNo, body.expectedDate || null, Math.round(total * 100) / 100, body.notes || null, req.user.id],
    )).rows[0];

    for (const item of body.items) {
      let unitCost = item.unitCost;
      if (unitCost === undefined) {
        const p = await client.query('select cost_price from products where id = $1 and company_id = $2',
          [item.productId, req.user.companyId]);
        unitCost = p.rows[0]?.cost_price || 0;
      }
      await client.query(
        'insert into purchase_order_items (po_id, product_id, qty, unit_cost) values ($1,$2,$3,$4)',
        [po.id, item.productId, item.qty, unitCost],
      );
    }

    await logActivity(client, {
      companyId: req.user.companyId,
      userId: req.user.id,
      action: 'purchase_order.created',
      entity: 'purchase_order',
      entityId: po.id,
      meta: { poNo, total: po.total },
    });

    return po;
  });

  res.status(201).json({ purchaseOrder: result });
}));

router.patch('/purchase-orders/:id/receive', adminOnly, ah(async (req, res) => {
  const body = z.object({
    expiryDate: z.string().optional().nullable(),
  }).parse(req.body);

  const result = await tx(async (client) => {
    const poRes = await client.query(
      'select * from purchase_orders where id = $1 and company_id = $2 for update',
      [req.params.id, req.user.companyId],
    );
    if (!poRes.rowCount) throw new HttpError(404, 'Purchase order not found');
    const po = poRes.rows[0];
    if (po.status === 'received') throw new HttpError(400, 'This order was already received');

    const items = await client.query('select * from purchase_order_items where po_id = $1', [po.id]);
    const branchId = po.branch_id || req.user.branchId;

    for (const item of items.rows) {
      if (!item.product_id) continue;
      await client.query(
        'update products set stock_qty = stock_qty + $1, cost_price = $2, updated_at = now() where id = $3',
        [item.qty, item.unit_cost, item.product_id],
      );
      await client.query(
        `insert into product_batches (company_id, product_id, branch_id, batch_no, quantity, expiry_date)
         values ($1,$2,$3,$4,$5,$6)`,
        [req.user.companyId, item.product_id, branchId, `${po.po_no}-${item.id.slice(0, 4)}`,
          item.qty, body.expiryDate || null],
      );
      await client.query(
        `insert into stock_movements (company_id, product_id, branch_id, type, qty, reference, note, user_id)
         values ($1,$2,$3,'in',$4,$5,'Purchase order received',$6)`,
        [req.user.companyId, item.product_id, branchId, item.qty, po.po_no, req.user.id],
      );
    }

    await client.query(`update purchase_orders set status = 'received' where id = $1`, [po.id]);
    await logActivity(client, {
      companyId: req.user.companyId,
      userId: req.user.id,
      action: 'purchase_order.received',
      entity: 'purchase_order',
      entityId: po.id,
      meta: { poNo: po.po_no, items: items.rowCount },
    });

    return { ...po, status: 'received' };
  });

  res.json({ purchaseOrder: result });
}));

export default router;
