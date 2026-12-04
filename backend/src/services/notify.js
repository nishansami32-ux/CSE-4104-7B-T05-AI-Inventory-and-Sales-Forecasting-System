import nodemailer from 'nodemailer';
import { query } from '../db.js';
import { config } from '../config.js';

let transporter = null;

function getTransport() {
  if (!config.smtp.host) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.secure,
      auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
    });
  }
  return transporter;
}

const htmlWrap = (body) => `
  <div style="font-family:Inter,Segoe UI,Arial,sans-serif;background:#f4f6fb;padding:32px">
    <div style="max-width:560px;margin:auto;background:#fff;border-radius:16px;padding:32px;border:1px solid #e2e8f0">
      <div style="font-weight:800;letter-spacing:3px;color:#0b1226;font-size:18px">VELTORY</div>
      <div style="height:1px;background:#e2e8f0;margin:18px 0"></div>
      <div style="color:#334155;font-size:14px;line-height:1.7">${String(body).replace(/\n/g, '<br/>')}</div>
      <div style="margin-top:26px;font-size:11px;color:#94a3b8">Sent by Veltory · AI Inventory OS</div>
    </div>
  </div>`;

export async function sendEmail({ companyId, to, subject, body }) {
  const row = await query(
    `insert into notifications (company_id, channel, recipient, subject, body, status)
     values ($1,'email',$2,$3,$4,'queued') returning id`,
    [companyId, to, subject || 'Veltory update', body],
  );
  const id = row.rows[0].id;
  const transport = getTransport();
  if (!transport) {
    return { id, status: 'queued', reason: 'SMTP is not configured — message stored in outbox' };
  }
  try {
    await transport.sendMail({ from: config.smtp.from, to, subject: subject || 'Veltory update', text: body, html: htmlWrap(body) });
    await query(`update notifications set status = 'sent' where id = $1`, [id]);
    return { id, status: 'sent' };
  } catch (err) {
    await query(`update notifications set status = 'failed', error = $1 where id = $2`, [err.message, id]);
    return { id, status: 'failed', error: err.message };
  }
}

export async function sendWhatsApp({ companyId, to, body }) {
  const row = await query(
    `insert into notifications (company_id, channel, recipient, body, status)
     values ($1,'whatsapp',$2,$3,'queued') returning id`,
    [companyId, to, body],
  );
  const id = row.rows[0].id;
  const { sid, token, from } = config.twilio;
  if (!sid || !token) {
    return { id, status: 'queued', reason: 'Twilio is not configured — message stored in outbox' };
  }
  try {
    const payload = new URLSearchParams({
      From: from,
      To: to.startsWith('whatsapp:') ? to : `whatsapp:${to}`,
      Body: body,
    });
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: payload,
    });
    if (!res.ok) throw new Error(`Twilio responded ${res.status}`);
    await query(`update notifications set status = 'sent' where id = $1`, [id]);
    return { id, status: 'sent' };
  } catch (err) {
    await query(`update notifications set status = 'failed', error = $1 where id = $2`, [err.message, id]);
    return { id, status: 'failed', error: err.message };
  }
}
