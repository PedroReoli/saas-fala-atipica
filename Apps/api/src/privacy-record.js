const { z } = require('zod')
const time = z.iso.datetime()
module.exports = function record(register) {
  register({
    path: '/privacy/record',
    tag: 'Privacidade',
    method: 'post',
    roles: ['manager', 'pro', 'tutor'],
    summary: 'Obter extrato da própria conta adulta',
    description:
      'Dados cadastrais, até dez entradas e dez protocolos recentes. Não substitui atendimento sobre prontuários. Sem seleção de conta.',
    body: z.strictObject({ confirm: z.literal(true) }),
    example: { confirm: true },
    output: z.strictObject({
      generatedAt: time,
      name: z.string(),
      email: z.email(),
      role: z.enum(['manager', 'pro', 'tutor']),
      logins: z.array(time).max(10),
      requests: z
        .array(
          z.strictObject({
            id: z.uuid(),
            kind: z.enum(['access', 'correct', 'remove', 'revoke']),
            state: z.enum(['received', 'review', 'answered']),
            updatedAt: time,
          }),
        )
        .max(10),
    }),
    sample: {
      generatedAt: '2026-12-21T10:00:00.000Z',
      name: 'Gestão',
      email: 'gestao@example.invalid',
      role: 'manager',
      logins: [],
      requests: [],
    },
    handle({ db, user }) {
      const logins = db
        .prepare(
          `SELECT strftime('%Y-%m-%dT%H:%M:%fZ',created_at) at FROM audit
        WHERE actor_id=? AND action='login.accepted' ORDER BY id DESC LIMIT 10`,
        )
        .all(user.id)
        .map((row) => row.at)
      const requests = db
        .prepare(
          `SELECT id,kind,state,updated_at updatedAt FROM privacy_requests
        WHERE account_id=? ORDER BY created_at DESC,id DESC LIMIT 10`,
        )
        .all(user.id)
      return {
        generatedAt: new Date().toISOString(),
        name: user.name,
        email: user.email,
        role: user.role,
        logins,
        requests,
      }
    },
  })
}
