const { randomUUID } = require('node:crypto')

// Somente identificadores diretos da conta adulta. Nunca apagar vínculos ou o prontuário por cascata.
module.exports = function redact(ctx) {
  const { db, body, user, fail } = ctx
  const { requestId, userId } = body.action
  const ready = db
    .prepare(
      `SELECT 1 FROM privacy_requests p JOIN users u ON u.id=p.account_id
 JOIN blocked_accounts b ON b.user_id=u.id
 WHERE p.id=? AND u.id=? AND u.role<>'kid' AND p.kind='remove' AND p.state='answered'
 AND NOT EXISTS(SELECT 1 FROM links WHERE user_id=u.id AND revoked_at IS NULL)
 AND NOT EXISTS(SELECT 1 FROM org_members WHERE user_id=u.id AND revoked_at IS NULL)
 AND NOT EXISTS(SELECT 1 FROM pro_licenses WHERE pro_id=u.id AND status<>'suspended')
 AND NOT EXISTS(SELECT 1 FROM pro_invoices WHERE pro_id=u.id AND state='open')
 AND NOT EXISTS(SELECT 1 FROM privacy_requests WHERE account_id=u.id AND state<>'answered')
 AND NOT EXISTS(SELECT 1 FROM redactions WHERE user_id=u.id)`,
    )
    .get(requestId, userId)
  if (!ready) fail(409, 'NOT_READY', 'Confira bloqueio, vínculos, contratos e encerramento do protocolo.')
  db.prepare('INSERT INTO redactions(request_id,user_id,reviewer) VALUES(?,?,?)').run(
    requestId,
    userId,
    user.id,
  )
  db.prepare("UPDATE users SET name='Conta desativada',email=?,password_hash='disabled' WHERE id=?").run(
    randomUUID() + '@example.invalid',
    userId,
  )
  db.prepare('DELETE FROM workforce_mfa WHERE user_id=?').run(userId)
  ctx.auditResource = requestId
  ctx.auditTarget = userId
}
