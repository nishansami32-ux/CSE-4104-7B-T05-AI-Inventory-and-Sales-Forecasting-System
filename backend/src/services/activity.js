/** Append an audit-trail row. Accepts a pool or a transaction client. */
export async function logActivity(db, { companyId, userId, action, entity, entityId, meta = {} }) {
  await db.query(
    `insert into activity_log (company_id, user_id, action, entity, entity_id, meta)
     values ($1, $2, $3, $4, $5, $6)`,
    [companyId, userId || null, action, entity || null, entityId ? String(entityId) : null, JSON.stringify(meta)],
  );
}
