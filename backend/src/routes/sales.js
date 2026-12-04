import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { auth } from '../middleware/auth.js';
import { ah, HttpError } from '../utils/async.js';
import { createSale } from '../services/sales.js';
import { buildInvoicePdf } from '../services/invoice.js';

const router = Router();
router.use(auth);

router.post('/', ah(async (req, res) => {
  const body = z.object({
    items: z.array(z.object({
      productId: z.string().uuid(),
      qty: z.coerce.number().int().positive(),
      price: z.coerce.number().min(0).optional().nullable(),
    })).min(1),
    discount: z.coerce.number().min(0).default(0),
    taxRate: z.coerce.number().min(0).max(100).default(0),
    paymentMethod: z.string().trim().max(30).default('cash'),
    customerName: z.string().trim().max(120).optional(),
    customerPhone: z.string().trim().max(30).optional().nullable(),
    clientRef: z.string().trim().max(120).optional().nullable(),
    note: z.string().trim().max(300).optional().nullable(),
    branchId: z.string().uuid().optional().nullable(),
  }).parse(req.body);

  const result = await createSale({
    companyId: req.user.companyId,
    branchId: body.branchId || req.user.branchId || null,
    userId: req.user.id,
    items: body.items,
    discount: body.discount,
    taxRate: body.taxRate,
    paymentMethod: body.paymentMethod,
    customerName: body.customerName,
    customerPhone: body.customerPhone,
    clientRef: body.clientRef,
    note: body.note,
    channel: 'pos',
  });

  res.status(201).json(result);
}));

router.get('/', ah(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 100, 300);
  const { rows } = await query(
    `select s.*, u.name as sold_by_name, b.name as branch_name,
            (select count(*)::int from sale_items si where si.sale_id = s.id) as item_count
     from sales s
     left join users u on u.id = s.sold_by
     left join branches b on b.id = s.branch_id
     where s.company_id = $1
     order by s.created_at desc limit $2`,
    [req.user.companyId, limit],
  );
  res.json({ sales: rows });
}));

router.get('/:id', ah(async (req, res) => {
  const saleRes = await query(
    `select s.*, u.name as sold_by_name, b.name as branch_name
     from sales s left join users u on u.id = s.sold_by
     left join branches b on b.id = s.branch_id
     where s.id = $1 and s.company_id = $2`,
    [req.params.id, req.user.companyId],
  );
  if (!saleRes.rowCount) throw new HttpError(404, 'Sale not found');
  const items = await query('select * from sale_items where sale_id = $1 order by id', [req.params.id]);
  res.json({ sale: saleRes.rows[0], items: items.rows });
}));

router.get('/:id/invoice.pdf', ah(async (req, res) => {
  const saleRes = await query(
    `select s.*, b.name as branch_name, b.address as branch_address, b.phone as branch_phone
     from sales s left join branches b on b.id = s.branch_id
     where s.id = $1 and s.company_id = $2`,
    [req.params.id, req.user.companyId],
  );
  if (!saleRes.rowCount) throw new HttpError(404, 'Sale not found');
  const sale = saleRes.rows[0];

  const [items, company] = await Promise.all([
    query('select * from sale_items where sale_id = $1 order by id', [sale.id]),
    query('select * from companies where id = $1', [req.user.companyId]),
  ]);

  const buffer = await buildInvoicePdf({
    sale,
    items: items.rows,
    company: company.rows[0],
    branch: { name: sale.branch_name },
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${sale.invoice_no}.pdf"`);
  res.send(buffer);
}));

export default router;
