const { z } = require('zod')
const { randomUUID } = require('node:crypto')
const { memberRole, requireLicense } = require('./institution')

const id = z.string().regex(/^[\w-]{1,128}$/)
const name = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[^\x00-\x1f\x7f]+$/)
const capacity = z.int().min(1).max(10000)
const unit = z.strictObject({
  id,
  name,
  capacity,
  revision: z.int().positive(),
  staff: z.int().nonnegative(),
  groups: z.int().nonnegative(),
})
const sample = { id: 'unidade-1', name: 'Centro', capacity: 10, revision: 1, staff: 0, groups: 0 }
const fields = `SELECT id,name,capacity,revision,
 (SELECT count(*) FROM unit_staff WHERE org_id=u.org_id AND unit_id=u.id) staff,
 (SELECT count(*) FROM unit_groups WHERE org_id=u.org_id AND unit_id=u.id) groups
 FROM org_units u WHERE u.org_id=?`
const missing = (fail) => fail(404, 'NOT_FOUND', 'Registro indisponível para esta conta.')
const conflict = (fail) => fail(409, 'CONFLICT', 'Atualize a lista e confira o nome e as vagas da unidade.')
const endpoint = '/organizations/:orgId/units'
const kind = z.enum(['pro', 'group'])
const directory = `SELECT 'pro' kind,m.user_id id,u.name,s.unit_id unitId
 FROM org_members m JOIN users u ON u.id=m.user_id
 LEFT JOIN unit_staff s ON s.org_id=m.org_id AND s.member_id=m.user_id
 WHERE m.org_id=$org AND m.revoked_at IS NULL AND m.role='pro'
 UNION ALL
 SELECT 'group',g.id,g.name,s.unit_id FROM org_groups g
 LEFT JOIN unit_groups s ON s.org_id=g.org_id AND s.member_id=g.id
 WHERE g.org_id=$org AND g.archived_at IS NULL`
const allocation = z.strictObject({ kind, id, unitId: id.nullable() })
const example = { kind: 'group', id: 'grupo-1', unitId: sample.id }

module.exports = function units(register) {
  const route = (spec) =>
    register({
      ...spec,
      tag: 'Instituições',
      roles: ['manager'],
      handle(ctx) {
        if (memberRole(ctx) === 'pro') ctx.fail(403, 'FORBIDDEN', 'Somente gestão.')
        return spec.handle(ctx)
      },
    })
  function list(path, summary, schema, row, sql) {
    route({
      method: 'get',
      path,
      summary,
      description: 'Somente gestão. Até 100 registros por página. Sem matrículas.',
      query: z.strictObject({
        limit: z.coerce.number().int().min(1).max(100).default(100),
        offset: z.coerce.number().int().min(0).max(100000).default(0),
      }),
      output: z.strictObject({ items: z.array(schema).max(100) }),
      sample: { items: [row] },
      handle({ db, params, query }) {
        return {
          items: db
            .prepare(sql + ' LIMIT $limit OFFSET $offset')
            .all({ $org: params.orgId, $limit: query.limit, $offset: query.offset }),
        }
      },
    })
  }
  list(
    endpoint,
    'Consultar vagas por unidade',
    unit,
    sample,
    fields.replace('org_id=?', 'org_id=$org') + ' ORDER BY name,id',
  )
  list(
    endpoint + '/directory',
    'Ver distribuição da equipe e grupos',
    allocation.extend({ name }),
    { ...example, name: 'Manhã' },
    directory + ' ORDER BY name,kind,id',
  )
  route({
    method: 'post',
    path: endpoint,
    summary: 'Cadastrar ou editar unidade',
    description:
      'Gestão. Para editar, informe o identificador e a revisão atual. Cada vaga corresponde a um profissional.',
    body: z.strictObject({
      name,
      capacity,
      edit: z.strictObject({ id, revision: z.int().positive() }).optional(),
    }),
    example: { name: sample.name, capacity: 10 },
    output: unit,
    sample,
    handle(ctx) {
      const {
        db,
        params: { orgId },
        body,
        fail,
      } = ctx
      const key = body.edit?.id ?? randomUUID()
      const read = () => db.prepare(fields + ' AND id=?').get(orgId, key)
      if (body.edit) {
        const previous = read()
        if (!previous) missing(fail)
        if (previous.revision !== body.edit.revision || previous.staff > body.capacity) conflict(fail)
        if (body.capacity > previous.capacity) requireLicense(db, orgId, fail)
        if (
          !db
            .prepare(
              'UPDATE OR IGNORE org_units SET name=?,capacity=?,revision=revision+1 WHERE org_id=? AND id=?',
            )
            .run(body.name, body.capacity, orgId, key).changes
        )
          conflict(fail)
      } else {
        requireLicense(db, orgId, fail)
        if (
          !db
            .prepare('INSERT INTO org_units(org_id,id,name,capacity) VALUES(?,?,?,?) ON CONFLICT DO NOTHING')
            .run(orgId, key, body.name, body.capacity).changes
        )
          conflict(fail)
      }
      ctx.auditAction = body.edit ? 'edit' : 'create'
      ctx.auditTarget = key
      return read()
    },
  })
  route({
    method: 'post',
    path: endpoint + '/directory',
    summary: 'Alocar profissional ou grupo',
    description:
      'Gestão. Informe a unidade anterior ou null. O destino null libera a vaga. A alocação não concede acesso.',
    body: allocation.extend({ previous: id.nullable() }),
    example: { ...example, previous: null },
    output: allocation,
    sample: example,
    handle(ctx) {
      const {
        db,
        params: { orgId },
        body: { kind, id, unitId, previous },
        fail,
      } = ctx
      const current = db
        .prepare('SELECT unitId FROM (' + directory + ') WHERE kind=$kind AND id=$id')
        .get({ $org: orgId, $kind: kind, $id: id })
      if (!current) missing(fail)
      if (current.unitId !== previous) conflict(fail)
      const table = kind === 'pro' ? 'unit_staff' : 'unit_groups'
      if (unitId) {
        requireLicense(db, orgId, fail)
        const target = db.prepare(fields + ' AND id=?').get(orgId, unitId)
        if (!target) missing(fail)
        if (kind === 'pro' && unitId !== previous && target.staff >= target.capacity) conflict(fail)
        db.prepare(
          'INSERT INTO ' +
            table +
            '(org_id,member_id,unit_id) VALUES(?,?,?) ON CONFLICT(org_id,member_id) DO UPDATE SET unit_id=excluded.unit_id',
        ).run(orgId, id, unitId)
      } else {
        db.prepare('DELETE FROM ' + table + ' WHERE org_id=? AND member_id=?').run(orgId, id)
      }
      ctx.auditAction = kind + (unitId ? '.assign' : '.release')
      ctx.auditResource = unitId ?? previous ?? orgId
      ctx.auditTarget = id
      return { kind, id, unitId }
    },
  })
}
