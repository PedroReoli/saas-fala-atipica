const { createHash, randomBytes, randomUUID } = require('node:crypto')
const { z } = require('zod')

const id = z.string().regex(/^[\w-]{1,128}$/)
const name = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[^\x00-\x1f\x7f]+$/)
const code = z.string().regex(/^[\w-]{43}$/)
const role = z.enum(['owner', 'manager', 'pro'])
const kind = z.enum(['group', 'class'])
const org = z.strictObject({ id, name, role })
const group = z.strictObject({ id, name, kind })
const enrollment = z.strictObject({ id, name, groupName: name })
const exampleOrg = { id: 'escola-1', name: 'Escola de exemplo', role: 'owner' }
const exampleGroup = { id: 'turma-1', name: 'Turma da manhã', kind: 'class' }
const revoked = { revoked: true }
const removal = { method: 'delete', output: z.strictObject({ revoked: z.literal(true) }), sample: revoked }
const prefix = '/organizations/:orgId'
const staff = ['manager', 'pro']
const now = () => new Date().toISOString()
const digest = (value) => createHash('sha256').update(value).digest('hex')
const missing = (fail) => fail(404, 'NOT_FOUND', 'Registro indisponível para esta conta.')
const denied = (fail) => fail(403, 'FORBIDDEN', 'Esta função não permite a operação.')
const conflict = (fail) => fail(409, 'CONFLICT', 'Já existe um vínculo ativo ou nome de grupo em uso.')

function memberRole({ db, params, user, fail }) {
  const member = db
    .prepare(
      `SELECT role FROM org_members
    WHERE org_id=? AND user_id=? AND revoked_at IS NULL`,
    )
    .get(params.orgId, user.id)
  if (!member) missing(fail)
  return member.role
}

function listing(route, spec, schema, sample, sql, scope) {
  route({
    ...spec,
    method: 'get',
    query: z.strictObject({
      limit: z.coerce.number().int().min(1).max(100).default(100),
      offset: z.coerce.number().int().min(0).max(100000).default(0),
    }),
    output: z.strictObject({ items: z.array(schema).max(100) }),
    sample: { items: [sample] },
    description: spec.description + ' Ordem alfabética e identificador. Até 100 por página.',
    handle(ctx) {
      if (ctx.params.orgId) memberRole(ctx)
      const items = ctx.db
        .prepare(sql + ' LIMIT ? OFFSET ?')
        .all(...scope(ctx), ctx.query.limit, ctx.query.offset)
      return { items }
    },
  })
}

// A política comercial só alcança expansão da organização. Saída, revogação,
// histórico e acesso individual continuam disponíveis em todos os estados.
function requireLicense(db, orgId, fail) {
  if (process.env.FALA_REQUIRE_LICENSE !== '1') return
  const active = db.prepare(
    "SELECT 1 FROM commercial_licenses WHERE org_id=? AND status='active' AND expires_at>?",
  ).get(orgId, now())
  if (!active) fail(403, 'LICENSE_REQUIRED', 'A organização precisa de uma licença ativa para esta operação.')
}

function insertGroup(db, params, row, fail) {
  const groupId = randomUUID()
  const created = db
    .prepare(
      `INSERT INTO org_groups(org_id,id,name,kind)
    VALUES (?,?,?,?) ON CONFLICT DO NOTHING`,
    )
    .run(params.orgId, groupId, row.name, row.kind)
  if (!created.changes) conflict(fail)
  return { id: groupId, ...row }
}

function management(route) {
  listing(
    route,
    {
      path: '/organizations',
      roles: staff,
      summary: 'Listar minhas organizações',
      description: 'Retorna a função atual em cada organização com vínculo ativo.',
    },
    org,
    exampleOrg,
    `SELECT o.id,o.name,m.role FROM orgs o JOIN org_members m ON o.id=m.org_id
    WHERE m.user_id=? AND m.revoked_at IS NULL ORDER BY o.name,o.id`,
    (ctx) => [ctx.user.id],
  )

  listing(
    route,
    {
      path: prefix + '/members',
      roles: staff,
      summary: 'Consultar equipe',
      description: 'Qualquer membro ativo vê nome e função dos colegas. Não inclui responsáveis ou crianças.',
    },
    org,
    { id: 'pro-1', name: 'Profissional de exemplo', role: 'pro' },
    `SELECT u.id,u.name,m.role FROM org_members m JOIN users u ON u.id=m.user_id
    WHERE m.org_id=? AND m.revoked_at IS NULL ORDER BY u.name,u.id`,
    (ctx) => [ctx.params.orgId],
  )

  listing(
    route,
    {
      path: prefix + '/groups',
      roles: staff,
      summary: 'Consultar grupos e turmas',
      description: 'Equipe ativa. Apenas grupos abertos, sem participantes ou contagens individuais.',
    },
    group,
    exampleGroup,
    `SELECT id,name,kind FROM org_groups
    WHERE org_id=? AND archived_at IS NULL ORDER BY name,id`,
    (ctx) => [ctx.params.orgId],
  )

  route({
    method: 'post',
    path: '/organizations',
    roles: ['manager'],
    summary: 'Criar organização',
    description: 'Cria a organização e atribui a titularidade à conta gestora na mesma transação.',
    body: z.strictObject({ name }),
    example: { name: exampleOrg.name },
    output: org,
    sample: exampleOrg,
    handle({ db, user, body }) {
      const orgId = randomUUID()
      db.prepare('INSERT INTO orgs(id,name) VALUES (?,?)').run(orgId, body.name)
      db.prepare("INSERT INTO org_members(org_id,user_id,role) VALUES (?,?,'owner')").run(orgId, user.id)
      return { id: orgId, name: body.name, role: 'owner' }
    },
  })
  route({
    method: 'post',
    path: prefix + '/groups',
    roles: ['manager'],
    summary: 'Abrir grupo ou turma',
    description: 'Titular ou gestor. Nome único entre grupos ativos. Quando exigida, a licença da organização precisa estar vigente.',
    body: z.strictObject({ name, kind }),
    example: { name: exampleGroup.name, kind: 'class' },
    output: group,
    sample: exampleGroup,
    handle(ctx) {
      const { db, params, body, fail } = ctx
      if (memberRole(ctx) === 'pro') denied(fail)
      requireLicense(db, params.orgId, fail)
      return insertGroup(db, params, body, fail)
    },
  })
  route({
    method: 'post', path: prefix + '/groups/import', roles: ['manager'],
    summary: 'Cadastrar até 25 grupos ou turmas em conjunto',
    description: 'Somente titular ou gestor da organização. Um conflito cancela o lote inteiro. Não aceita matrículas.',
    body: z.strictObject({items:z.array(z.strictObject({name,kind})).min(1).max(25)}),
    example: {items:[{name:'Manhã',kind:'class'}]},
    output: z.strictObject({created:z.int().min(1).max(25)}), sample:{created:1},
    handle(ctx) {
      const {db, params, body, fail} = ctx
      if (memberRole(ctx) === 'pro') denied(fail)
      requireLicense(db, params.orgId, fail)
      for (const row of body.items) insertGroup(db, params, row, fail)
      return {created:body.items.length}
    },
  })
  route({
    method:'get',path:prefix+'/overview',roles:['manager'],
    summary:'Consultar estrutura e vigência institucional',
    description:'Gestão ativa. Não inclui famílias, matrículas, valores ou dados clínicos.',
    output:z.strictObject({professionals:z.int(),managers:z.int(),groups:z.int(),classes:z.int(),
      invitations:z.int(),plan:z.enum(['basic','plus','enterprise']).nullable(),
      status:z.enum(['active','expired','suspended','none']),expiresAt:z.iso.datetime().nullable()}),
    sample:{professionals:1,managers:1,groups:2,classes:1,invitations:0,plan:null,status:'none',expiresAt:null},
    handle(ctx) {
      if (memberRole(ctx) === 'pro') denied(ctx.fail)
      return ctx.db.prepare(`SELECT
        (SELECT count(*) FROM org_members WHERE org_id=$org AND revoked_at IS NULL AND role='pro') professionals,
        (SELECT count(*) FROM org_members WHERE org_id=$org AND revoked_at IS NULL AND role<>'pro') managers,
        (SELECT count(*) FROM org_groups WHERE org_id=$org AND archived_at IS NULL AND kind='group') groups,
        (SELECT count(*) FROM org_groups WHERE org_id=$org AND archived_at IS NULL AND kind='class') classes,
        (SELECT count(*) FROM org_invitations WHERE org_id=$org AND role<>'tutor' AND accepted_at IS NULL
          AND revoked_at IS NULL AND expires_at>$now) invitations,
        plan, CASE WHEN status IS NULL THEN 'none' WHEN status='suspended' THEN status
          WHEN expires_at<=$now THEN 'expired' ELSE status END status, expires_at expiresAt
        FROM (SELECT $org org_id) LEFT JOIN commercial_licenses USING(org_id)`).get({$org:ctx.params.orgId,$now:now()})
    },
  })
  route({
    ...removal,
    path: prefix + '/groups/:groupId',
    roles: ['manager'],
    summary: 'Arquivar grupo',
    description:
      'Titular ou gestor. Encerra matrículas e convites pendentes desse grupo e preserva o histórico.',
    handle(ctx) {
      const { db, params, fail } = ctx
      if (memberRole(ctx) === 'pro') denied(fail)
      if (
        !db
          .prepare('UPDATE org_groups SET archived_at=? WHERE org_id=? AND id=? AND archived_at IS NULL')
          .run(now(), params.orgId, params.groupId).changes
      )
        missing(fail)
      return revoked
    },
  })
  route({
    ...removal,
    path: prefix + '/members/:userId',
    roles: staff,
    summary: 'Sair ou remover membro',
    description:
      'O titular pode remover outros membros. Os demais só podem sair da própria equipe. Titularidade não transferível.',
    handle(ctx) {
      const { db, user, params, fail } = ctx
      const owner = memberRole(ctx) === 'owner'
      const self = params.userId === user.id
      if ((owner && self) || (!owner && !self)) denied(fail)
      if (
        !db
          .prepare(
            `UPDATE org_members SET revoked_at=?
        WHERE org_id=? AND user_id=? AND role<>'owner' AND revoked_at IS NULL`,
          )
          .run(now(), params.orgId, params.userId).changes
      )
        missing(fail)
      return revoked
    },
  })
}

function pending({ db, user, body, fail }) {
  const row = db
    .prepare(
      `SELECT i.*,o.name,g.name groupName FROM org_invitations i
    JOIN orgs o ON o.id=i.org_id JOIN org_members m ON m.org_id=i.org_id AND m.user_id=i.creator
    LEFT JOIN org_groups g ON g.org_id=i.org_id AND g.id=i.group_id
    WHERE i.digest=? AND i.recipient=? AND i.role=? AND i.accepted_at IS NULL AND i.revoked_at IS NULL
      AND i.expires_at>? AND m.revoked_at IS NULL
      AND (m.role='owner' OR (m.role='manager' AND i.role='tutor'))
      AND (i.group_id IS NULL OR (g.id IS NOT NULL AND g.archived_at IS NULL))`,
    )
    .get(digest(body.code), user.id, user.role, now())
  if (!row) missing(fail)
  return row
}

function invitations(route) {
  const email = z.email().max(254)
  route({
    method: 'post',
    path: prefix + '/invitations',
    roles: ['manager'],
    summary: 'Convidar equipe ou responsável',
    description:
      'Somente titular convida a equipe. Gestor ou titular convida responsável para um grupo. A conta precisa existir. Código pessoal de uso único válido por 24 horas. Quando exigida, a licença precisa estar ativa ao emitir e aceitar o convite.',
    body: z.union([
      z.strictObject({ email, role: z.enum(staff) }),
      z.strictObject({ email, role: z.literal('tutor'), groupId: id }),
    ]),
    example: { email: 'tutor-1@example.invalid', role: 'tutor', groupId: exampleGroup.id },
    output: z.strictObject({ code, expiresAt: z.iso.datetime() }),
    sample: { code: 'A'.repeat(43), expiresAt: '2027-01-02T12:00:00.000Z' },
    handle(ctx) {
      const {
        db,
        user,
        params: { orgId },
        body,
        fail,
      } = ctx
      const issuer = memberRole(ctx)
      if (issuer !== 'owner' && !(issuer === 'manager' && body.role === 'tutor')) denied(fail)
      requireLicense(db, orgId, fail)
      if (
        body.groupId &&
        !db
          .prepare('SELECT 1 FROM org_groups WHERE org_id=? AND id=? AND archived_at IS NULL')
          .get(orgId, body.groupId)
      )
        missing(fail)
      const target = db
        .prepare('SELECT id FROM users WHERE email=? AND role=? AND id<>?')
        .get(body.email, body.role, user.id)
      if (!target) missing(fail)
      if (
        db
          .prepare('SELECT 1 FROM org_members WHERE org_id=? AND user_id=? AND revoked_at IS NULL')
          .get(orgId, target.id)
      )
        conflict(fail)
      const value = randomBytes(32).toString('base64url')
      const expiresAt = new Date(Date.now() + 86400000).toISOString()
      db.prepare(
        `INSERT INTO org_invitations(digest,org_id,creator,recipient,role,group_id,expires_at)
        VALUES (?,?,?,?,?,?,?)`,
      ).run(digest(value), orgId, user.id, target.id, body.role, body.groupId ?? null, expiresAt)
      return { code: value, expiresAt }
    },
  })
  route({
    method: 'post',
    path: '/organization-invitations/preview',
    roles: [...staff, 'tutor'],
    summary: 'Conferir o destino do convite',
    description:
      'Apenas o destinatário pode consultar. Mostra organização, função e grupo antes do aceite. Não consome o código.',
    body: z.strictObject({ code }),
    example: { code: 'A'.repeat(43) },
    output: z.strictObject({ name, role: z.enum(['manager', 'pro', 'tutor']), groupName: name.nullable() }),
    sample: { name: exampleOrg.name, role: 'tutor', groupName: exampleGroup.name },
    handle(ctx) {
      const { name, role, groupName, org_id } = pending(ctx)
      ctx.auditResource = org_id
      return { name, role, groupName }
    },
  })
  route({
    method: 'post',
    path: '/organization-invitations/accept',
    roles: [...staff, 'tutor'],
    summary: 'Aceitar convite pessoal',
    description:
      'Equipe aceita sem childId. Responsável autoriza apenas uma criança vinculada. Uma matrícula ativa por criança e organização. Não concede acesso clínico.',
    body: z.strictObject({ code, childId: id.optional() }),
    example: { code: 'A'.repeat(43), childId: 'child-1' },
    output: z.strictObject({ accepted: z.literal(true) }),
    sample: { accepted: true },
    handle(ctx) {
      const { db, user, body, fail } = ctx
      const row = pending(ctx)
      requireLicense(db, row.org_id, fail)
      ctx.auditResource = row.org_id
      ctx.auditTarget = body.childId ?? user.id
      if ((user.role === 'tutor') !== Boolean(body.childId))
        fail(400, 'INVALID_INPUT', 'Confira a seleção da criança.')
      const date = now()
      if (
        !db
          .prepare(
            `UPDATE org_invitations SET accepted_at=? WHERE digest=? AND expires_at>?
        AND accepted_at IS NULL AND revoked_at IS NULL`,
          )
          .run(date, row.digest, date).changes
      )
        missing(fail)
      if (user.role === 'tutor') {
        if (
          !db
            .prepare('SELECT 1 FROM care_links WHERE user_id=? AND child_id=? AND revoked_at IS NULL')
            .get(user.id, body.childId)
        )
          missing(fail)
        if (
          !db
            .prepare(
              `INSERT INTO org_enrollments(org_id,group_id,child_id,tutor_id,joined_at)
          VALUES (?,?,?,?,?) ON CONFLICT DO NOTHING`,
            )
            .run(row.org_id, row.group_id, body.childId, user.id, date).changes
        )
          conflict(fail)
      } else {
        if (
          !db
            .prepare(
              `INSERT INTO org_members(org_id,user_id,role) VALUES (?,?,?)
          ON CONFLICT(org_id,user_id) DO UPDATE SET revoked_at=NULL,role=excluded.role
          WHERE org_members.revoked_at IS NOT NULL`,
            )
            .run(row.org_id, user.id, user.role).changes
        )
          conflict(fail)
      }
      return { accepted: true }
    },
  })
}

function enrollments(route) {
  listing(
    route,
    {
      path: '/children/:childId/enrollments',
      roles: ['tutor'],
      summary: 'Consultar matrículas autorizadas',
      description: 'Somente o responsável que autorizou cada matrícula ativa vê a organização e o grupo.',
    },
    enrollment,
    { id: exampleOrg.id, name: exampleOrg.name, groupName: exampleGroup.name },
    `SELECT o.id,o.name,g.name groupName FROM org_enrollments e
    JOIN orgs o ON o.id=e.org_id JOIN org_groups g ON g.org_id=e.org_id AND g.id=e.group_id
    WHERE e.child_id=? AND e.tutor_id=? AND e.revoked_at IS NULL AND g.archived_at IS NULL ORDER BY o.name,o.id`,
    (ctx) => [ctx.params.childId, ctx.user.id],
  )

  route({
    ...removal,
    path: prefix + '/enrollments/:childId',
    roles: ['tutor'],
    summary: 'Encerrar matrícula',
    description:
      'Somente o responsável que autorizou a matrícula pode encerrá-la. O registro histórico permanece.',
    handle({ db, params, user, fail }) {
      if (
        !db
          .prepare(
            `UPDATE org_enrollments SET revoked_at=?
        WHERE org_id=? AND child_id=? AND tutor_id=? AND revoked_at IS NULL`,
          )
          .run(now(), params.orgId, params.childId, user.id).changes
      )
        missing(fail)
      return revoked
    },
  })
}

function institution(register) {
  const route = (spec) => register({ tag: 'Instituições', ...spec })
  management(route)
  invitations(route)
  enrollments(route)
}
module.exports = institution
module.exports.memberRole = memberRole
module.exports.requireLicense = requireLicense
