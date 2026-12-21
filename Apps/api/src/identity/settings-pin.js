const { z } = require('zod')
const { createHash } = require('node:crypto')
const { authenticate, reserveAttempt, hashPassword, matchesPassword } = require('../core/identity')

const pin = z.string().regex(/^[0-9]{6}$/)
const path = '/children/:childId/settings-pin'
const tag = 'Ajustes do Kids'
const output = z.strictObject({ enabled: z.boolean() })
const sample = { enabled: true }
const current = (db, child) =>
  db.prepare('SELECT pin_hash FROM settings_pins WHERE child_id=?').get(child)?.pin_hash

function input(value) {
  return 'kids-settings-v1:' + value
}

// A preparação assíncrona antecede a transação do roteador. Negar antes de gastar CPU.
function reserve({ db, user, params: { childId }, fail }) {
  if (
    !db
      .prepare('SELECT 1 FROM care_links WHERE child_id=? AND user_id=? AND revoked_at IS NULL')
      .get(childId, user.id)
  )
    fail(404, 'NO_LINK', 'Recurso indisponível.')
  const account = createHash('sha256')
    .update(JSON.stringify(['settings-pin', user.id, childId]))
    .digest('hex')
  if (!reserveAttempt(db, account)) fail(429, 'LIMIT', 'Aguarde um minuto antes de repetir.')
}

function check(ctx) {
  const { db, params, user, token, fail, prepared } = ctx
  if (authenticate(db, token)?.id !== user.id) fail(401, 'NO_SESSION', 'Entre novamente.')
  if (current(db, params.childId) !== prepared.previous)
    fail(409, 'CONFLICT', 'O PIN mudou. Consulte novamente.')
}

module.exports = (register) => {
  register({
    method: 'get',
    path,
    tag,
    roles: ['tutor', 'kid'],
    output,
    sample,
    summary: 'Consultar proteção dos ajustes do Kids',
    description: 'Informa apenas se há PIN configurado para a criança.',
    handle: ({ db, params }) => ({ enabled: current(db, params.childId) !== undefined }),
  })
  register({
    method: 'post',
    path,
    tag,
    roles: ['tutor'],
    output,
    sample,
    summary: 'Definir, trocar ou remover PIN dos ajustes',
    description: 'Seis algarismos ou null para remover. Até cinco alterações por minuto por conta e criança.',
    body: z.strictObject({ pin: pin.nullable() }),
    example: { pin: null },
    async prepare(ctx) {
      reserve(ctx)
      const previous = current(ctx.db, ctx.params.childId)
      const hash = ctx.body.pin === null ? null : await hashPassword(input(ctx.body.pin))
      return { previous, hash }
    },
    handle(ctx) {
      check(ctx)
      const {
        db,
        params: { childId },
        prepared: { hash },
      } = ctx
      if (hash === null) db.prepare('DELETE FROM settings_pins WHERE child_id=?').run(childId)
      else
        db.prepare(
          'INSERT INTO settings_pins(child_id,pin_hash) VALUES(?,?) ON CONFLICT(child_id) DO UPDATE SET pin_hash=excluded.pin_hash',
        ).run(childId, hash)
      ctx.auditAction = hash === null ? 'removed' : 'configured'
      return { enabled: hash !== null }
    },
  })
  register({
    method: 'post',
    path: path + '/verify',
    tag,
    roles: ['kid'],
    summary: 'Validar PIN para abrir ajustes do Kids',
    description: 'Até cinco verificações por minuto por conta e criança. Não fornece sessão de responsável.',
    body: z.strictObject({ pin }),
    example: { pin: '123456' },
    output: z.strictObject({ verified: z.literal(true) }),
    sample: { verified: true },
    async prepare(ctx) {
      reserve(ctx)
      const previous = current(ctx.db, ctx.params.childId)
      return {
        previous,
        valid: previous !== undefined && (await matchesPassword(input(ctx.body.pin), previous)),
      }
    },
    handle(ctx) {
      check(ctx)
      if (!ctx.prepared.valid) ctx.fail(403, 'INVALID_PIN', 'PIN inválido ou indisponível.')
      return { verified: true }
    },
  })
}
