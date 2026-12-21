const { checkCapacity } = require('../commerce/pro-plans')
const { requireLicense } = require('../commerce/pro-licenses')
const continuity = require('./continuity')
const { z } = require('zod')
const { randomUUID, randomBytes, createHash } = require('node:crypto')
const { login, logout } = require('../core/identity')

const profile = z.strictObject({
  id: z.string(),
  name: z.string(),
  email: z.email(),
  role: z.enum(['kid', 'pro', 'tutor', 'manager']),
})
const child = z.strictObject({ id: z.string(), name: z.string() })
const roles = profile.shape.role.options
const sample = { id: 'tutor-1', name: 'Perfil tutor-1', email: 'tutor-1@example.invalid', role: 'tutor' }
const demo = { id: 'child-1', name: 'Criança 1' }
const digest = (value) => createHash('sha256').update(value).digest('hex')
const page = z.strictObject({
  q: z.string().trim().max(80).default(''),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).max(100000).default(0),
})

module.exports = function access(register) {
  const route = (spec) => register({ tag: 'Acesso', ...spec })
  continuity.routes(route)
  route({
    method: 'post',
    path: '/login',
    summary: 'Iniciar sessão',
    roles: [],
    description:
      'Credenciais individuais. Até cinco tentativas por conta em um minuto. O token expira em oito horas. Em produção, profissionais e gestores enviam otp de seis dígitos do autenticador.',
    body: z.strictObject({ email: z.email().max(254), password: z.string().min(1).max(256), client: require('./devices').metadata.optional(), otp: z.string().regex(/^\d{6}$/).optional() }),
    example: { email: sample.email, password: 'exemplo-nao-utilizavel' },
    output: z.strictObject({ token: z.string().length(43), user: profile, expiresAt: z.iso.datetime() }),
    sample: { token: 'Z'.repeat(43), user: sample, expiresAt: '2026-12-20T16:00:00.000Z' },
    async handle({ body, db, fail, requestId }) {
      return (
        (await login(db, body.email, body.password, requestId, body.otp, body.client)) ??
        fail(401, 'INVALID_LOGIN', 'Confira suas credenciais ou aguarde para tentar novamente.')
      )
    },
  })
  route({
    method: 'get',
    path: '/me',
    roles,
    summary: 'Conferir a sessão',
    description: 'Identidade atual confirmada pelo servidor.',
    output: profile,
    sample,
    handle: ({ user }) => user,
  })
  route({
    method: 'post',
    path: '/logout',
    roles,
    summary: 'Encerrar sessão',
    description: 'Revoga imediatamente este token.',
    output: z.strictObject({ revoked: z.boolean() }),
    sample: { revoked: true },
    handle({ db, token, requestId }) {
      return { revoked: logout(db, token, requestId) }
    },
  })
  route({
    method: 'get',
    path: '/children',
    roles: ['kid', 'pro', 'tutor'],
    summary: 'Localizar crianças vinculadas',
    description: 'Busca parcial por nome, por ordem de nome e identificador. Somente vínculos ativos.',
    query: page,
    output: z.strictObject({ items: z.array(child), limit: z.int(), offset: z.int() }),
    sample: { items: [demo], limit: 25, offset: 0 },
    handle({ db, user, query: { q, limit, offset } }) {
      const items = db
        .prepare(
          `SELECT c.id,c.name FROM care_links l JOIN children c ON c.id=l.child_id
        WHERE l.user_id=? AND l.revoked_at IS NULL AND instr(lower(c.name),lower(?))>0
        ORDER BY c.name,c.id LIMIT ? OFFSET ?`,
        )
        .all(user.id, q, limit, offset)
      return { items, limit, offset }
    },
  })
  route({
    method: 'post',
    path: '/children',
    roles: ['pro'],
    summary: 'Cadastrar uma criança',
    description: 'Apenas profissional licenciado. Cria somente o vínculo do autor. Outros adultos precisam aceitar convite.',
    body: z.strictObject({ name: z.string().trim().min(1).max(120) }),
    example: { name: demo.name },
    output: child,
    sample: demo,
    handle({ db, body, user, fail }) {
      requireLicense(db, user.id, fail)
      checkCapacity(db, user.id, fail)
      const id = randomUUID()
      db.prepare('INSERT INTO children(id,name) VALUES (?,?)').run(id, body.name)
      db.prepare('INSERT INTO links(user_id,child_id) VALUES (?,?)').run(user.id, id)
      return { id, name: body.name }
    },
  })
  route({
    method: 'post',
    path: '/children/:childId/invitations',
    roles: ['tutor', 'pro'],
    summary: 'Convidar uma conta',
    description:
      'Convite pessoal de uso único por 24 horas. Um profissional convida apenas tutor. O tutor pode vincular um perfil infantil ou um adulto.',
    body: z.strictObject({ email: z.email().max(254), role: z.enum(['tutor', 'pro', 'kid']) }),
    example: { email: sample.email, role: 'tutor' },
    output: z.strictObject({ code: z.string().length(43), expiresAt: z.iso.datetime() }),
    sample: { code: 'A'.repeat(43), expiresAt: '2026-12-21T12:00:00.000Z' },
    handle({ db, user, body, params: { childId }, fail }) {
      if (user.role === 'pro' && body.role !== 'tutor') fail(403, 'ROLE', 'Convite não permitido.')
      const recipient = db
        .prepare('SELECT id FROM users WHERE email=? AND role=? AND id<>?')
        .get(body.email, body.role, user.id)
      if (!recipient) fail(404, 'NOT_FOUND', 'Confira a conta e a função.')
      const code = randomBytes(32).toString('base64url'),
        expires = Date.now() + 86400000
      db.prepare('INSERT INTO invitations VALUES (?,?,?,?,?,NULL)').run(
        digest(code),
        childId,
        user.id,
        recipient.id,
        expires,
      )
      return { code, expiresAt: new Date(expires).toISOString() }
    },
  })
  route({
    method: 'post',
    path: '/invitations/accept',
    roles: ['tutor', 'pro', 'kid'],
    summary: 'Aceitar vínculo individual',
    description:
      'A conta destinatária ativa o vínculo apenas se o emissor ainda tem acesso e o convite não expirou.',
    body: z.strictObject({ code: z.string().length(43) }),
    example: { code: 'A'.repeat(43) },
    output: child,
    sample: demo,
    handle(ctx) {
      const { db, user, body, fail } = ctx
      if (user.role === 'pro') requireLicense(db, user.id, fail)
      const hash = digest(body.code)
      const transfer = user.role === 'pro' && continuity.accept(ctx, hash)
      const row = transfer || db
        .prepare(
          `SELECT c.id,c.name FROM invitations i JOIN children c ON c.id=i.child_id
        JOIN care_links l ON l.user_id=i.creator AND l.child_id=c.id WHERE l.revoked_at IS NULL
        AND i.digest=? AND i.recipient=? AND i.accepted IS NULL AND i.expires>?`,
        )
        .get(hash, user.id, Date.now())
      if (!row) fail(404, 'NOT_FOUND', 'Convite indisponível.')
      if (
        user.role === 'kid' &&
        db.prepare('SELECT 1 FROM links WHERE user_id=? AND revoked_at IS NULL').get(user.id)
      )
        fail(409, 'LINK_EXISTS', 'Perfil infantil já vinculado.')
      if (user.role === 'pro' && !db.prepare(
        'SELECT 1 FROM links WHERE user_id=? AND child_id=? AND revoked_at IS NULL',
      ).get(user.id, row.id)) checkCapacity(db, user.id, fail)
      // A transação IMMEDIATE serializa dois aceites para a última vaga.
      if (user.role === 'pro' && db.prepare(`SELECT count(*) total FROM links l
        JOIN users u ON u.id=l.user_id WHERE u.role='pro' AND l.child_id=?
        AND l.revoked_at IS NULL AND u.id<>?`).get(row.id, user.id).total >= 5)
        fail(409, 'TEAM_FULL', 'A equipe já tem cinco profissionais.')
      if (!transfer) db.prepare('UPDATE invitations SET accepted=? WHERE digest=?').run(Date.now(), hash)
      db.prepare(
        `INSERT INTO links(user_id,child_id) VALUES (?,?)
        ON CONFLICT(user_id,child_id) DO UPDATE SET revoked_at=NULL`,
      ).run(user.id, row.id)
      return row
    },
  })
  route({
    method: 'delete',
    path: '/children/:childId/links/:userId',
    roles: ['pro', 'tutor'],
    summary: 'Revogar vínculo',
    description:
      'Profissional pode sair se outro profissional ou responsável estiver vinculado. A saída cancela seus horários planejados para essa criança. Tutor pode revogar vínculo profissional ou infantil ou sair da própria conta vinculada.',
    output: z.strictObject({ revoked: z.literal(true) }),
    sample: { revoked: true },
    handle({ db, user, params: { childId, userId }, fail }) {
      const target = db.prepare('SELECT role FROM users WHERE id=?').get(userId)
      if (userId !== user.id && (user.role !== 'tutor' || !['pro', 'kid'].includes(target?.role)))
        fail(403, 'ROLE', 'Revogação não permitida.')
      if (
        user.role === 'pro' &&
        !db
          .prepare(
            `SELECT 1 FROM links l JOIN users u ON u.id=l.user_id
          WHERE l.child_id=? AND l.user_id<>? AND l.revoked_at IS NULL AND u.role IN ('pro','tutor')`,
          )
          .get(childId, userId)
      )
        fail(
          409,
          'LAST_PRO',
          'Convide um responsável e aguarde o aceite antes de encerrar o último vínculo profissional.',
        )
      if (
        !db
          .prepare(
            "UPDATE links SET revoked_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE user_id=? AND child_id=? AND revoked_at IS NULL",
          )
          .run(userId, childId).changes
      )
        fail(404, 'NOT_FOUND', 'Vínculo indisponível.')
      db.prepare(
        'DELETE FROM invitations WHERE child_id=? AND (creator=? OR recipient=?) AND accepted IS NULL',
      ).run(childId, userId, userId)
      return { revoked: true }
    },
  })
}
