const { z } = require('zod')

const profile = z.enum(['tutor', 'manager', 'pro'])
const state = z.enum(['invited', 'active', 'suspended', 'declined'])
const category = z.enum(['navigation', 'performance', 'content', 'accessibility', 'other'])
const status = z.enum(['new', 'reviewing', 'resolved'])
const id = z.int().positive()
const rating = z.int().min(1).max(5)
const item = z.strictObject({ id, category, rating, status, created: z.iso.datetime() })
const member = z.strictObject({
  id, email: z.string(), role: profile, state, revision: id, updated: z.iso.datetime(), total: z.int().nonnegative(),
})
const output = z.strictObject({
  state: state.or(z.literal('none')), revision: z.int().nonnegative(), items: z.array(item).max(20),
})
const sample = { state: 'none', revision: 0, items: [] }
const fields = 'id,category,rating,status,created'
const find = (db, userId) => db.prepare('SELECT id,state,revision FROM beta_members WHERE user_id=?').get(userId)
const conflict = (fail) => fail(409, 'CONFLICT', 'Atualize o piloto e confira a situação atual.')

function personal({ db, user }) {
  const row = find(db, user.id)
  if (!row) return sample
  const items = db.prepare('SELECT ' + fields + ' FROM beta_feedback WHERE member_id=? ORDER BY id DESC LIMIT 20')
    .all(row.id)
  return { state: row.state, revision: row.revision, items }
}

function transition(ctx, memberId, revision, next) {
  const changed = ctx.db.prepare('UPDATE beta_members SET state=?,revision=revision+1,updated=? WHERE id=? AND revision=?')
    .run(next, new Date().toISOString(), memberId, revision)
  if (!changed.changes) conflict(ctx.fail)
  ctx.auditResource = String(memberId)
}

function submit(ctx, row) {
  const { db, body, fail } = ctx
  if (row.state !== 'active') fail(403, 'BETA_INACTIVE', 'A participação no piloto está inativa.')
  const previous = db.prepare('SELECT * FROM beta_feedback WHERE member_id=? AND request_id=?').get(row.id, body.requestId)
  if (previous) {
    if (previous.category !== body.category || previous.rating !== body.rating || previous.revision !== body.revision)
      conflict(fail)
    ctx.auditAction = 'replay'
    ctx.auditResource = String(previous.id)
    return
  }
  const since = new Date(Date.now() - 86400000).toISOString()
  if (db.prepare('SELECT COUNT(*) n FROM beta_feedback WHERE member_id=? AND created>=?').get(row.id, since).n >= 10)
    fail(429, 'BETA_LIMIT', 'São permitidas dez avaliações por conta em 24 horas.')
  const result = db.prepare(`INSERT INTO beta_feedback(member_id,request_id,revision,category,rating,created)
    VALUES (?,?,?,?,?,?)`).run(row.id, body.requestId, row.revision, body.category, body.rating, new Date().toISOString())
  ctx.auditResource = String(result.lastInsertRowid)
}

function participate(ctx) {
  const { db, user, body, fail } = ctx
  const row = find(db, user.id)
  if (!row || row.revision !== body.revision) conflict(fail)
  ctx.auditAction = body.action
  if (body.action === 'feedback') submit(ctx, row)
  else {
    const expected = body.action === 'leave' ? 'active' : 'invited'
    if (row.state !== expected) conflict(fail)
    transition(ctx, row.id, row.revision, body.action === 'accept' ? 'active' : 'declined')
  }
  return personal(ctx)
}

function manage(ctx) {
  const { db, body, fail } = ctx
  ctx.auditAction = body.action
  if (body.action === 'invite') {
    const user = db.prepare(`SELECT id FROM users WHERE email=? AND role IN ('manager','pro','tutor')
      AND NOT EXISTS (SELECT 1 FROM blocked_accounts WHERE user_id=users.id)`).get(body.email)
    if (!user) fail(404, 'UNAVAILABLE', 'Conta adulta indisponível.')
    const result = db.prepare(`INSERT INTO beta_members(user_id,state,revision,updated)
      VALUES (?,'invited',1,?) ON CONFLICT(user_id) DO NOTHING`).run(user.id, new Date().toISOString())
    if (!result.changes) conflict(fail)
    ctx.auditTarget = user.id
    ctx.auditResource = String(result.lastInsertRowid)
  } else if (body.action === 'review' || body.action === 'resolve') {
    const review = body.action === 'review'
    const result = db.prepare('UPDATE beta_feedback SET status=? WHERE id=? AND status=?')
      .run(review ? 'reviewing' : 'resolved', body.id, review ? 'new' : 'reviewing')
    if (!result.changes) conflict(fail)
    ctx.auditResource = String(body.id)
  } else {
    const row = db.prepare('SELECT user_id,state FROM beta_members WHERE id=?').get(body.id)
    if (!row) conflict(fail)
    const suspend = body.action === 'suspend'
    if (suspend !== ['active','invited'].includes(row.state)) conflict(fail)
    if (!suspend && db.prepare('SELECT 1 FROM blocked_accounts WHERE user_id=?').get(row.user_id)) conflict(fail)
    ctx.auditTarget = row.user_id
    transition(ctx, body.id, body.revision, suspend ? 'suspended' : 'invited')
  }
  return { saved: true }
}

function overview({ db, query }) {
  const limit = query.before ?? Number.MAX_SAFE_INTEGER
  if (query.section === 'members') {
    const members = db.prepare(`SELECT m.id,u.email,u.role,m.state,m.revision,m.updated,
      (SELECT count(*) FROM beta_feedback f WHERE f.member_id=m.id) total
      FROM beta_members m JOIN users u ON u.id=m.user_id WHERE m.id<? ORDER BY m.id DESC LIMIT 21`).all(limit)
    return { members: members.slice(0, 20), items: [], more: members.length > 20 }
  }
  // A triagem não exige identidade, e-mail ou histórico clínico.
  const items = db.prepare('SELECT ' + fields + ' FROM beta_feedback WHERE status=? AND id<? ORDER BY id DESC LIMIT 21')
    .all(query.section, limit)
  return { members: [], items: items.slice(0, 20), more: items.length > 20 }
}

module.exports = (register) => {
  const beta = { tag: 'Piloto', roles: profile.options, path: '/beta', output, sample }
  const admin = { tag: 'Piloto', admin: true, roles: ['admin'], path: '/admin/beta' }
  register({
    ...beta, method: 'get', summary: 'Consultar participação e avaliações próprias',
    description: 'Conta adulta. Últimas vinte avaliações com situação da triagem.', handle: personal,
  })
  register({
    ...beta, method: 'post', summary: 'Responder convite, sair do piloto ou avaliar',
    description: 'Somente convidados podem aceitar. Até dez avaliações por conta ativa em 24 horas. Repita o mesmo requestId apenas com dados idênticos.',
    body: z.union([
      z.strictObject({ action: z.enum(['accept','decline','leave']), revision: id }),
      z.strictObject({ action: z.literal('feedback'), category, rating, revision: id, requestId: z.uuid() }),
    ]),
    example: { action: 'accept', revision: 1 }, handle: participate,
  })
  register({
    ...admin, method: 'get', summary: 'Consultar participantes ou avaliações do piloto',
    description: 'Até 20 registros em ordem decrescente de ID. Para continuar, informe o último ID em before.',
    query: z.strictObject({ section: z.enum(['members', ...status.options]).default('members'), before: z.coerce.number().int().positive().optional() }),
    output: z.strictObject({ members: z.array(member).max(20), items: z.array(item).max(20), more: z.boolean() }),
    sample: { members: [], items: [], more: false }, handle: overview,
  })
  register({
    ...admin, method: 'post', summary: 'Gerenciar convites e triagem',
    description: 'Convite interno por conta adulta existente. Um novo convite após suspensão ou saída exige aceite. A triagem segue de nova para em análise e depois concluída.',
    body: z.union([
      z.strictObject({ action: z.literal('invite'), email: z.email().max(254) }),
      z.strictObject({ action: z.enum(['suspend','reinvite']), id, revision: id }),
      z.strictObject({ action: z.enum(['review','resolve']), id }),
    ]),
    output: z.strictObject({ saved: z.literal(true) }), sample: { saved: true },
    example: { action: 'invite', email: 'pro-1@example.invalid' }, handle: manage,
  })
}
