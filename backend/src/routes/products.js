import { Router } from 'express';
import { z } from 'zod';
import { query, tx } from '../db.js';
import { auth } from '../middleware/auth.js';
import { ah, HttpError } from '../utils/async.js';
import { logActivity } from '../services/activity.js';

const router = Router();
router.use(auth);

const FIELDS = {
  name: 'name',
  sku: 'sku',
  category: 'category',
  unit: 'unit',
  barcode: 'barcode',
  costPrice: 'cost_price',
  price: 'price',
  reorderLevel: 'reorder_level',
  expiryTracked: 'expiry_tracked',
  supplierId: 'supplier_id',
  imageUrl: 'image_url',
};

async function defaultBranchId(companyId) {
  const { rows } = await query(
    'select id from branches where company_id = $1 order by is_default desc, created_at limit 1',
    [companyId],
  );
  return rows[0]?.id || null;
}

router.get('/', ah(async (req, res) => {
  const search = (req.query.search || '').toString().trim() || null;
  const category = (req.query.category || '').toString().trim() || null;
  const low = ['1', 'true'].includes(String(req.query.low));

  const { rows } = await query(
    `select p.*, s.name as supplier_name,
            (select min(b.expiry_date) from product_batches b
              where b.product_id = p.id and b.quantity > 0) as nearest_expiry,
            round(p.stock_qty * p.cost_price, 2) as stock_value,
            round(((p.price - p.cost_price) / nullif(p.price, 0)) * 100, 1) as margin_pct
     from products p left join suppliers s on s.id = p.supplier_id
     where p.company_id = $1 and p.is_active = true
       and ($2::text is null or p.name ilike '%' || $2 || '%' or p.sku ilike '%' || $2 || '%' or p.barcode = $2)
       and ($3::text is null or p.category = $3)
       and ($4::boolean is not true or p.stock_qty <= p.reorder_level)
     order by p.name asc
     limit 400`,
    [req.user.companyId, search, category, low],
  );
  res.json({ products: rows });
}));

router.get('/meta', ah(async (req, res) => {
  const { rows } = await query(
    `select category, count(*)::int as products, coalesce(sum(stock_qty),0)::int as units
     from products where company_id = $1 and is_active = true
     group by category order by products desc`,
    [req.user.companyId],
  );
  res.json({ categories: rows });
}));

router.get('/barcode/:code', ah(async (req, res) => {
  const { rows } = await query(
    `select * from products
     where company_id = $1 and (barcode = $2 or lower(sku) = lower($2)) and is_active = true
     limit 1`,
    [req.user.companyId, req.params.code],
  );
  if (!rows.length) throw new HttpError(404, 'No product matches that barcode');
  res.json({ product: rows[0] });
}));

router.get('/:id', ah(async (req, res) => {
  const productRes = await query(
    `select p.*, s.name as supplier_name
     from products p left join suppliers s on s.id = p.supplier_id
     where p.id = $1 and p.company_id = $2`,
    [req.params.id, req.user.companyId],
  );
  if (!productRes.rowCount) throw new HttpError(404, 'Product not found');

  const [batches, movements] = await Promise.all([
    query(
      `select * from product_batches where product_id = $1 and quantity > 0 order by expiry_date nulls last`,
      [req.params.id],
    ),
    query(
      `select sm.*, u.name as user_name from stock_movements sm
       left join users u on u.id = sm.user_id
       where sm.product_id = $1 order by sm.created_at desc limit 30`,
      [req.params.id],
    ),
  ]);

  res.json({ product: productRes.rows[0], batches: batches.rows, movements: movements.rows });
}));

router.post('/', ah(async (req, res) => {
  const body = z.object({
    name: z.string().trim().min(2).max(120),
    sku: z.string().trim().max(60).optional(),
    category: z.string().trim().max(60).optional(),
    unit: z.string().trim().max(20).optional(),
    barcode: z.string().trim().max(60).optional().nullable(),
    costPrice: z.coerce.number().min(0).default(0),
    price: z.coerce.number().min(0).default(0),
    stockQty: z.coerce.number().int().min(0).default(0),
    reorderLevel: z.coerce.number().int().min(0).default(5),
    expiryTracked: z.boolean().default(true),
    expiryDate: z.string().optional().nullable(),
    supplierId: z.string().uuid().optional().nullable(),
    imageUrl: z.string().url().optional().nullable(),
  }).parse(req.body);

  const branchId = req.user.branchId || (await defaultBranchId(req.user.companyId));
  const sku = body.sku || `SKU-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

  const product = await tx(async (client) => {
    const { rows } = await client.query(
      `insert into products
        (company_id, supplier_id, sku, name, category, unit, barcode, cost_price, price,
         stock_qty, reorder_level, expiry_tracked, image_url)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) returning *`,
      [req.user.companyId, body.supplierId || null, sku, body.name, body.category || 'General',
        body.unit || 'pcs', body.barcode || null, body.costPrice, body.price, body.stockQty,
        body.reorderLevel, body.expiryTracked, body.imageUrl || null],
    );
    const created = rows[0];

    if (body.stockQty > 0) {
      await client.query(
        `insert into product_batches (company_id, product_id, branch_id, batch_no, quantity, expiry_date)
         values ($1,$2,$3,$4,$5,$6)`,
        [req.user.companyId, created.id, branchId, `OPEN-${sku}`, body.stockQty, body.expiryDate || null],
      );
      await client.query(
        `insert into stock_movements (company_id, product_id, branch_id, type, qty, reference, note, user_id)
         values ($1,$2,$3,'in',$4,$5,'Opening stock',$6)`,
        [req.user.companyId, created.id, branchId, body.stockQty, `OPEN-${sku}`, req.user.id],
      );
    }

    await logActivity(client, {
      companyId: req.user.companyId,
      userId: req.user.id,
      action: 'product.created',
      entity: 'product',
      entityId: created.id,
      meta: { name: created.name, stock: body.stockQty },
    });

    return created;
  });

  res.status(201).json({ product });
}));

router.patch('/:id', ah(async (req, res) => {
  const body = z.object({
    name: z.string().trim().min(2).max(120).optional(),
    sku: z.string().trim().min(1).max(60).optional(),
    category: z.string().trim().max(60).optional(),
    unit: z.string().trim().max(20).optional(),
    barcode: z.string().trim().max(60).optional().nullable(),
    costPrice: z.coerce.number().min(0).optional(),
    price: z.coerce.number().min(0).optional(),
    reorderLevel: z.coerce.number().int().min(0).optional(),
    expiryTracked: z.boolean().optional(),
    supplierId: z.string().uuid().nullable().optional(),
    imageUrl: z.string().url().nullable().optional(),
  }).parse(req.body);

  const sets = [];
  const values = [req.params.id, req.user.companyId];
  for (const [key, column] of Object.entries(FIELDS)) {
    if (body[key] !== undefined) {
      values.push(body[key]);
      sets.push(`${column} = $${values.length}`);
    }
  }
  if (!sets.length) throw new HttpError(400, 'Nothing to update');

  const { rows } = await query(
    `update products set ${sets.join(', ')}, updated_at = now()
     where id = $1 and company_id = $2 returning *`,
    values,
  );
  if (!rows.length) throw new HttpError(404, 'Product not found');

  await logActivity(query, {
    companyId: req.user.companyId,
    userId: req.user.id,
    action: 'product.updated',
    entity: 'product',
    entityId: req.params.id,
    meta: body,
  });

  res.json({ product: rows[0] });
}));

router.delete('/:id', ah(async (req, res) => {
  const { rowCount } = await query(
    'update products set is_active = false, updated_at = now() where id = $1 and company_id = $2',
    [req.params.id, req.user.companyId],
  );
  if (!rowCount) throw new HttpError(404, 'Product not found');
  await logActivity(query, {
    companyId: req.user.companyId,
    userId: req.user.id,
    action: 'product.archived',
    entity: 'product',
    entityId: req.params.id,
  });
  res.json({ ok: true });
}));

/** Manual stock in / out / adjust / damage / return. */
router.post('/:id/adjust', ah(async (req, res) => {
  const body = z.object({
    type: z.enum(['in', 'out', 'adjust', 'damage', 'return']),
    qty: z.coerce.number().int().min(0),
    expiryDate: z.string().optional().nullable(),
    batchNo: z.string().trim().max(40).optional().nullable(),
    note: z.string().trim().max(300).optional().nullable(),
  }).parse(req.body);

  const result = await tx(async (client) => {
    const { rows } = await client.query(
      'select * from products where id = $1 and company_id = $2 for update',
      [req.params.id, req.user.companyId],
    );
    if (!rows.length) throw new HttpError(404, 'Product not found');
    const product = rows[0];
    const branchId = req.user.branchId || (await defaultBranchId(req.user.companyId));

    let delta;
    if (body.type === 'adjust') delta = body.qty - product.stock_qty;
    else if (body.type === 'in' || body.type === 'return') delta = body.qty;
    else delta = -body.qty;

    if (delta === 0) return { product, delta: 0 };
    if (product.stock_qty + delta < 0) {
      throw new HttpError(400, `Only ${product.stock_qty} ${product.unit} available`);
    }

    const updated = (await client.query(
      'update products set stock_qty = stock_qty + $1, updated_at = now() where id = $2 returning *',
      [delta, product.id],
    )).rows[0];

    if (delta > 0) {
      await client.query(
        `insert into product_batches (company_id, product_id, branch_id, batch_no, quantity, expiry_date)
         values ($1,$2,$3,$4,$5,$6)`,
        [req.user.companyId, product.id, branchId, body.batchNo || `ADJ-${Date.now().toString(36).toUpperCase()}`,
          delta, body.expiryDate || null],
      );
    } else {
      let remaining = -delta;
      const batches = await client.query(
        `select * from product_batches where product_id = $1 and quantity > 0
         order by (branch_id is not distinct from $2) desc, expiry_date nulls last, received_at
         for update`,
        [product.id, branchId],
      );
      for (const batch of batches.rows) {
        if (remaining <= 0) break;
        const take = Math.min(batch.quantity, remaining);
        await client.query('update product_batches set quantity = quantity - $1 where id = $2', [take, batch.id]);
        remaining -= take;
      }
    }

    const movementType = body.type === 'adjust' ? (delta > 0 ? 'in' : 'out') : body.type;
    await client.query(
      `insert into stock_movements (company_id, product_id, branch_id, type, qty, reference, note, user_id)
       values ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [req.user.companyId, product.id, branchId, movementType, delta,
        body.batchNo || 'MANUAL', body.note || `Manual ${body.type}`, req.user.id],
    );

    await logActivity(client, {
      companyId: req.user.companyId,
      userId: req.user.id,
      action: `stock.${body.type}`,
      entity: 'product',
      entityId: product.id,
      meta: { name: product.name, delta, note: body.note || null },
    });

    return { product: updated, delta };
  });

  res.json(result);
}));

export default router;
