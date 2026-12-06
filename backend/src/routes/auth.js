import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query, tx } from '../db.js';
import { config } from '../config.js';
import { auth, signToken } from '../middleware/auth.js';
import { ah, HttpError } from '../utils/async.js';
import { logActivity } from '../services/activity.js';

const router = Router();
const COLORS = ['#818cf8', '#34d399', '#f472b6', '#fbbf24', '#22d3ee', '#a78bfa'];

const toPublic = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: u.role,
  branchId: u.branch_id,
  companyId: u.company_id,
  companyName: u.company_name,
  companyCode: u.company_code,
  currency: u.currency,
  avatarColor: u.avatar_color,
  provider: u.provider,
});

const fetchUser = async (id) => {
  const { rows } = await query(
    `select u.*, c.name as company_name, c.company_code, c.currency
     from users u join companies c on c.id = u.company_id
     where u.id = $1`,
    [id],
  );
  return rows[0];
};

router.post('/register', ah(async (req, res) => {
  const body = z.object({
    companyName: z.string().trim().min(2).max(80),
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email(),
    password: z.string().min(8).max(72),
    companyCode: z.string().trim().max(20).optional(),
  }).parse(req.body);

  const duplicate = await query('select 1 from users where lower(email) = lower($1)', [body.email]);
  if (duplicate.rowCount) throw new HttpError(409, 'This email is already registered. Try signing in.');

  const base = (body.companyCode || body.companyName)
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 12) || 'VELTORY';
  const companyCode = `${base}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  const result = await tx(async (client) => {
    const companyRes = await client.query(
      `insert into companies (name, company_code, settings)
       values ($1, $2, '{"taxRate":0,"language":"en","lowStockAlerts":true,"weeklyReport":true}'::jsonb)
       returning *`,
      [body.companyName, companyCode],
    );
    const company = companyRes.rows[0];

    const branchRes = await client.query(
      `insert into branches (company_id, name, is_default) values ($1, 'Main Branch', true) returning *`,
      [company.id],
    );

    const hash = await bcrypt.hash(body.password, 10);
    const userRes = await client.query(
      `insert into users (company_id, branch_id, name, email, password_hash, role, avatar_color)
       values ($1,$2,$3,lower($4),$5,'admin',$6) returning *`,
      [company.id, branchRes.rows[0].id, body.name, body.email, hash, COLORS[Math.floor(Math.random() * COLORS.length)]],
    );

    await logActivity(client, {
      companyId: company.id,
      userId: userRes.rows[0].id,
      action: 'company.created',
      entity: 'company',
      entityId: company.id,
      meta: { companyName: company.name },
    });

    return { user: userRes.rows[0], company };
  });

  const token = signToken(result.user);
  res.status(201).json({
    token,
    user: toPublic({
      ...result.user,
      company_name: result.company.name,
      company_code: result.company.company_code,
      currency: result.company.currency,
    }),
  });
}));

router.post('/login', ah(async (req, res) => {
  const body = z.object({
    email: z.string().trim().email(),
    password: z.string().min(1),
  }).parse(req.body);

  const { rows } = await query(
    `select u.*, c.name as company_name, c.company_code, c.currency
     from users u join companies c on c.id = u.company_id
     where lower(u.email) = lower($1)`,
    [body.email],
  );
  const user = rows[0];
  if (!user || !user.password_hash) throw new HttpError(401, 'Email or password is incorrect');
  if (!user.is_active) throw new HttpError(403, 'This account has been deactivated');

  const ok = await bcrypt.compare(body.password, user.password_hash);
  if (!ok) throw new HttpError(401, 'Email or password is incorrect');

  res.json({ token: signToken(user), user: toPublic(user) });
}));

router.post('/facebook', ah(async (req, res) => {
  const body = z.object({
    accessToken: z.string().min(10),
    companyName: z.string().trim().min(2).max(80).optional(),
    companyCode: z.string().trim().max(20).optional(),
  }).parse(req.body);

  if (!config.facebook.appId) {
    throw new HttpError(501, 'Facebook login is not configured. Add FACEBOOK_APP_ID and FACEBOOK_APP_SECRET on the server.');
  }

  const graph = await fetch(
    `https://graph.facebook.com/me?fields=id,name,email&access_token=${encodeURIComponent(body.accessToken)}`,
  );
  if (!graph.ok) throw new HttpError(401, 'Facebook rejected that access token');
  const profile = await graph.json();
  if (!profile.email) throw new HttpError(400, 'Your Facebook account must have a verified email');

  const existing = await query(
    `select u.*, c.name as company_name, c.company_code, c.currency
     from users u join companies c on c.id = u.company_id
     where u.facebook_id = $1 or lower(u.email) = lower($2)`,
    [profile.id, profile.email],
  );

  if (existing.rowCount) {
    const user = existing.rows[0];
    if (!user.is_active) throw new HttpError(403, 'This account has been deactivated');
    await query('update users set facebook_id = $1, provider = $2 where id = $3', [profile.id, 'facebook', user.id]);
    return res.json({ token: signToken(user), user: toPublic(user) });
  }

  if (!body.companyName) {
    return res.status(409).json({
      error: 'No Veltory account is linked to this Facebook profile',
      needsCompany: true,
      profile: { name: profile.name, email: profile.email },
    });
  }

  const base = (body.companyCode || body.companyName).toUpperCase().replace(/[^A-Z0-9]+/g, '-').slice(0, 12) || 'VELTORY';
  const companyCode = `${base}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  const created = await tx(async (client) => {
    const company = (await client.query(
      `insert into companies (name, company_code) values ($1,$2) returning *`,
      [body.companyName, companyCode],
    )).rows[0];
    const branch = (await client.query(
      `insert into branches (company_id, name, is_default) values ($1,'Main Branch',true) returning *`,
      [company.id],
    )).rows[0];
    const user = (await client.query(
      `insert into users (company_id, branch_id, name, email, role, provider, facebook_id, avatar_color)
       values ($1,$2,$3,lower($4),'admin','facebook',$5,$6) returning *`,
      [company.id, branch.id, profile.name, profile.email, profile.id, COLORS[0]],
    )).rows[0];
    return { user, company };
  });

  res.status(201).json({
    token: signToken(created.user),
    user: toPublic({
      ...created.user,
      company_name: created.company.name,
      company_code: created.company.company_code,
      currency: created.company.currency,
    }),
  });
}));

router.get('/me', auth, ah(async (req, res) => {
  const user = await fetchUser(req.user.id);
  if (!user) throw new HttpError(401, 'Account no longer exists');
  res.json({ user: toPublic(user) });
}));

// POST /logout - JWT is stateless: the client discards the token.
router.post('/logout', auth, ah(async (req, res) => {
  await logActivity({ query }, {
    companyId: req.user.companyId,
    userId: req.user.id,
    action: 'user.logged_out',
    entity: 'user',
    entityId: req.user.id,
  });
  res.json({ ok: true, message: 'Logged out. Discard the token on the client.' });
}));

// GET /profile - assignment-style alias of /me
router.get('/profile', auth, ah(async (req, res) => {
  const user = await fetchUser(req.user.id);
  if (!user) throw new HttpError(401, 'Account no longer exists');
  res.json({ profile: toPublic(user), user: toPublic(user) });
}));

// PUT/PATCH /profile - update own name, email and avatar colour (tenant scoped)
const updateProfile = ah(async (req, res) => {
  const body = z.object({
    name: z.string().trim().min(2).max(120).optional(),
    email: z.string().trim().email().max(150).optional(),
    avatarColor: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  }).parse(req.body);

  const sets = [];
  const values = [req.user.id];
  const columns = { name: 'name', email: 'email', avatarColor: 'avatar_color' };
  for (const [key, column] of Object.entries(columns)) {
    if (body[key] !== undefined) {
      values.push(key === 'email' ? body[key].toLowerCase() : body[key]);
      sets.push(`${column} = $${values.length}`);
    }
  }
  if (!sets.length) throw new HttpError(400, 'No profile fields to update');

  if (body.email !== undefined) {
    const clash = await query(
      'select 1 from users where lower(email) = lower($1) and id <> $2',
      [body.email, req.user.id],
    );
    if (clash.rowCount) throw new HttpError(409, 'Email is already in use');
  }

  values.push(req.user.companyId);
  await query(
    `update users set ${sets.join(', ')} where id = $1 and company_id = $${values.length}`,
    values,
  );

  const user = await fetchUser(req.user.id);
  await logActivity({ query }, {
    companyId: req.user.companyId,
    userId: req.user.id,
    action: 'user.profile_updated',
    entity: 'user',
    entityId: req.user.id,
    meta: { fields: Object.keys(body) },
  });
  res.json({ profile: toPublic(user), user: toPublic(user) });
});
router.put('/profile', auth, updateProfile);
router.patch('/profile', auth, updateProfile);

router.post('/password', auth, ah(async (req, res) => {
  const body = z.object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8).max(72),
  }).parse(req.body);
  const { rows } = await query('select * from users where id = $1', [req.user.id]);
  const user = rows[0];
  if (!user?.password_hash) throw new HttpError(400, 'Password login is not enabled for this account');
  const ok = await bcrypt.compare(body.currentPassword, user.password_hash);
  if (!ok) throw new HttpError(401, 'Current password is incorrect');
  const hash = await bcrypt.hash(body.newPassword, 10);
  await query('update users set password_hash = $1 where id = $2', [hash, user.id]);
  res.json({ ok: true });
}));

export default router;
