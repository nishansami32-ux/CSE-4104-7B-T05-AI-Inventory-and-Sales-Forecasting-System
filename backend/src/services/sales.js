import { tx } from '../db.js';
import { logActivity } from './activity.js';
import { badRequest } from '../utils/async.js';

const money = (n) => Math.round((Number(n) || 0) * 100) / 100;

/**
 * Single source of truth for turning a cart / external order into a sale.
 * Handles stock validation, FIFO expiry-batch consumption, ledger entries,
 * idempotency for offline sync, and the audit trail.
 */
export async function createSale({
  companyId,
  branchId,
  userId = null,
  items,
  discount = 0,
  taxRate = 0,
  paymentMethod = 'cash',
  customerName = 'Walk-in',
  customerPhone = null,
  channel = 'pos',
  clientRef = null,
  note = null,
}) {
  if (!Array.isArray(items) || items.length === 0) throw badRequest('Cart is empty');

  const clean = items.map((item) => ({
    productId: item.productId,
    qty: Math.floor(Number(item.qty)),
    price: item.price === undefined || item.price === null ? null : Number(item.price),
  }));

  if (clean.some((i) => !i.productId || !Number.isFinite(i.qty) || i.qty <= 0)) {
    throw badRequest('Every line needs a product and a positive quantity');
  }

  return tx(async (client) => {
    // Idempotency: a retried offline sale must not double-deduct stock.
    if (clientRef) {
      const existing = await client.query(
        'select * from sales where company_id = $1 and client_ref = $2',
        [companyId, clientRef],
      );
      if (existing.rowCount) {
        const its = await client.query('select * from sale_items where sale_id = $1', [existing.rows[0].id]);
        return { sale: existing.rows[0], items: its.rows, duplicate: true };
      }
    }

    const ids = [...new Set(clean.map((i) => i.productId))];
    const found = await client.query(
      'select * from products where company_id = $1 and id = any($2::uuid[]) and is_active = true for update',
      [companyId, ids],
    );
    const products = new Map(found.rows.map((p) => [p.id, p]));

    const needed = new Map();
    for (const item of clean) {
      const product = products.get(item.productId);
      if (!product) throw badRequest('One of the products is no longer available');
      needed.set(item.productId, (needed.get(item.productId) || 0) + item.qty);
    }

    for (const [productId, qty] of needed) {
      const product = products.get(productId);
      if (product.stock_qty < qty) {
        throw badRequest(`Not enough stock for ${product.name} (${product.stock_qty} left)`);
      }
    }

    const lines = clean.map((item) => {
      const product = products.get(item.productId);
      const unitPrice = item.price === null || Number.isNaN(item.price) ? product.price : Math.max(0, item.price);
      return {
        product,
        qty: item.qty,
        unitPrice: money(unitPrice),
        unitCost: money(product.cost_price),
        lineTotal: money(unitPrice * item.qty),
      };
    });

    const subtotal = money(lines.reduce((sum, line) => sum + line.lineTotal, 0));
    const safeDiscount = money(Math.min(Math.max(Number(discount) || 0, 0), subtotal));
    const tax = money((subtotal - safeDiscount) * (Math.max(Number(taxRate) || 0, 0) / 100));
    const total = money(subtotal - safeDiscount + tax);

    const seq = await client.query(
      `select count(*)::int as n from sales where company_id = $1 and created_at >= current_date`,
      [companyId],
    );
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const invoiceNo = `INV-${stamp}-${String(seq.rows[0].n + 1).padStart(4, '0')}`;

    const saleResult = await client.query(
      `insert into sales
        (company_id, branch_id, invoice_no, customer_name, customer_phone, subtotal, discount, tax,
         total, payment_method, channel, client_ref, note, sold_by)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
       returning *`,
      [companyId, branchId || null, invoiceNo, customerName || 'Walk-in', customerPhone || null,
        subtotal, safeDiscount, tax, total, paymentMethod || 'cash', channel, clientRef, note, userId],
    );
    const sale = saleResult.rows[0];
    const savedItems = [];

    for (const line of lines) {
      const itemResult = await client.query(
        `insert into sale_items (sale_id, product_id, name_snapshot, qty, unit_price, unit_cost, line_total)
         values ($1,$2,$3,$4,$5,$6,$7) returning *`,
        [sale.id, line.product.id, line.product.name, line.qty, line.unitPrice, line.unitCost, line.lineTotal],
      );
      savedItems.push(itemResult.rows[0]);

      await client.query(
        'update products set stock_qty = stock_qty - $1, updated_at = now() where id = $2',
        [line.qty, line.product.id],
      );

      // Consume batches closest to expiry first, preferring the selling branch.
      let remaining = line.qty;
      const batches = await client.query(
        `select * from product_batches
         where product_id = $1 and quantity > 0
         order by (branch_id is not distinct from $2) desc, expiry_date nulls last, received_at asc
         for update`,
        [line.product.id, branchId || null],
      );
      for (const batch of batches.rows) {
        if (remaining <= 0) break;
        const take = Math.min(batch.quantity, remaining);
        await client.query('update product_batches set quantity = quantity - $1 where id = $2', [take, batch.id]);
        remaining -= take;
      }

      await client.query(
        `insert into stock_movements (company_id, product_id, branch_id, type, qty, reference, note, user_id)
         values ($1,$2,$3,'sale',$4,$5,$6,$7)`,
        [companyId, line.product.id, branchId || null, -line.qty, invoiceNo, channel === 'online' ? 'Online order' : null, userId],
      );
    }

    await logActivity(client, {
      companyId,
      userId,
      action: 'sale.created',
      entity: 'sale',
      entityId: sale.id,
      meta: { invoiceNo, total, channel, items: savedItems.length },
    });

    return { sale, items: savedItems, duplicate: false };
  });
}
