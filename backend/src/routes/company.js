import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query } from '../db.js';
import { auth, adminOnly } from '../middleware/auth.js';
import { ah, HttpError } from '../utils/async.js';
import { logActivity } from '../services/activity.js';

const router = Router();
router.use(auth);

router.get('/', ah(async (req, res) => {
  const { rows } = await query('select * from companies where id = $1', [req.user.companyId]);
  if (!rows.length) throw new HttpError(404, 'Company not found');
  const company = rows[0];
  const [staff, branches, products, sales] = await Promise.all([
    query('select count(*)::int as n from users where company_id = $1 and is_active', [company.id]),
    query('select count(*)::int as n from branches where company_id = $1', [company.id]),
    query('select count(*)::int as n from products where company_id = $1 and is_active', [company.id]),
    query('select count(*)::int as n from sales where company_id = $1', [company.id]),
  ]);
  res.json({
    company: {
      ...company,
      settings: {
        taxRate: 0,
        language: 'en',
        lowStockAlerts: true,
        weeklyReport: true,
        ...(company.settings || {}),
      },
      stats: {
        staff: staff.rows[0].n,
        branches: branches.rows[0].n,
        products: products.rows[0].n,
        sales: sales.rows[0].n,
      },
    },
  });
}));

router.patch('/', adminOnly, ah(async (req, res) => {
  const body = z.object({
    name: z.string().trim().min(2).max(80).optional(),
    currency: z.string().trim().min(1).max(8).optional(),
    settings: z.record(z.any()).optional(),
  }).parse(req.body);

  const { rows } = await query(
    `update companies set
       name = coalesce($2, name),
       currency = coalesce($3, currency),
       settings = coalesce(settings, '{}'::jsonb) || coalesce($4::jsonb, '{}'::jsonb)
     where id = $1 returning *`,
    [req.user.companyId, body.name || null, body.currency || null, body.settings ? JSON.stringify(body.settings) : null],
  );

  await logActivity(query, {
    companyId: req.user.companyId,
    userId: req.user.id,
    action: 'company.updated',
    entity: 'company',
    entityId: req.user.companyId,
  });

  res.json({ company: rows[0] });
}));

router.get('/staff', ah(async (req, res) => {
  const { rows } = await query(
    `select u.id, u.name, u.email, u.role, u.branch_id, u.is_active, u.avatar_color, u.created_at,
            b.name as branch_name
     from users u left join branches b on b.id = u.branch_id
     where u.company_id = $1 order by u.created_at`,
    [req.user.companyId],
  );
  res.json({ staff: rows });
}));

router.post('/staff', adminOnly, ah(async (req, res) => {
  const body = z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email(),
    password: z.string().min(8).max(72),
    role: z.enum(['admin', 'staff']).default('staff'),
    branchId: z.string().uuid().optional().nullable(),
  }).parse(req.body);

  const dup = await query('select 1 from users where lower(email) = lower($1)', [body.email]);
  if (dup.rowCount) throw new HttpError(409, 'That email is already in use');

  const hash = await bcrypt.hash(body.password, 10);
  const colors = ['#818cf8', '#34d399', '#f472b6', '#fbbf24', '#22d3ee'];
  const { rows } = await query(
    `insert into users (company_id, branch_id, name, email, password_hash, role, avatar_color)
     values ($1,$2,$3,lower($4),$5,$6,$7)
     returning id, name, email, role, branch_id, is_active, avatar_color`,
    [req.user.companyId, body.branchId || null, body.name, body.email, hash, body.role,
      colors[Math.floor(Math.random() * colors.length)]],
  );

  await logActivity(query, {
    companyId: req.user.companyId,
    userId: req.user.id,
    action: 'staff.created',
    entity: 'user',
    entityId: rows[0].id,
    meta: { role: body.role, email: body.email },
  });

  res.status(201).json({ user: rows[0] });
}));

router.patch('/staff/:id', adminOnly, ah(async (req, res) => {
  const body = z.object({
    name: z.string().trim().min(2).max(80).optional(),
    role: z.enum(['admin', 'staff']).optional(),
    branchId: z.string().uuid().nullable().optional(),
    isActive: z.boolean().optional(),
  }).parse(req.body);

  if (req.params.id === req.user.id && (body.role === 'staff' || body.isActive === false)) {
    throw new HttpError(400, 'You cannot demote or deactivate your own account');
  }

  const { rows } = await query(
    `update users set
       name = coalesce($3, name),
       role = coalesce($4, role),
       branch_id = coalesce($5, branch_id),
       is_active = coalesce($6, is_active)
     where id = $1 and company_id = $2
     returning id, name, email, role, branch_id, is_active`,
    [req.params.id, req.user.companyId, body.name || null, body.role || null,
      body.branchId === undefined ? null : body.branchId, body.isActive ?? null],
  );
  if (!rows.length) throw new HttpError(404, 'Staff member not found');

  await logActivity(query, {
    companyId: req.user.companyId,
    userId: req.user.id,
    action: 'staff.updated',
    entity: 'user',
    entityId: req.params.id,
    meta: body,
  });

  res.json({ user: rows[0] });
}));

router.delete('/staff/:id', adminOnly, ah(async (req, res) => {
  if (req.params.id === req.user.id) throw new HttpError(400, 'You cannot remove your own account');
  const { rowCount } = await query(
    'update users set is_active = false where id = $1 and company_id = $2',
    [req.params.id, req.user.companyId],
  );
  if (!rowCount) throw new HttpError(404, 'Staff member not found');
  await logActivity(query, {
    companyId: req.user.companyId,
    userId: req.user.id,
    action: 'staff.deactivated',
    entity: 'user',
    entityId: req.params.id,
  });
  res.json({ ok: true });
}));

export default router;
