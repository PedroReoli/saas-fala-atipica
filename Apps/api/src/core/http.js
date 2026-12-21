const { z } = require('zod')
const { transaction } = require('./db')
const { authenticate } = require('./identity')
const { createAdminAuth } = require('./admin-auth')
const { document } = require('../../config/swagger')

class Failure extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}
function fail(...args) {
  throw new Failure(...args)
}
function input(type, value) {
  const result = type.safeParse(value)
  if (!result.success) fail(400, 'INVALID_INPUT', 'Confira os campos enviados.')
  return result.data
}
function linked(db, user, child) {
  return !!db
    .prepare('SELECT 1 FROM care_links WHERE user_id=? AND child_id=? AND revoked_at IS NULL')
    .get(user.id, child)
}
function mount(app, db, events, modules) {
  const adminAuth = createAdminAuth()
  const routes = []
  function register(spec) {
    const id = spec.method + spec.path.replace(/[/:]+/g, '_')
    const params = z.strictObject(
      Object.fromEntries(
        [...spec.path.matchAll(/:(\w+)/g)].map(([, key]) => [key, z.string().regex(/^[\w-]{1,128}$/)]),
      ),
    )
    if (routes.some((r) => r.id === id)) throw Error('Rota duplicada ' + id)
    routes.push({ ...spec, id, params })
  }
  for (const install of modules) install(register)
  const contract = document(routes)
  for (const r of routes) {
    app[r.method]('/api/v1' + r.path, async (req, res) => {
      const token = /^Bearer ([\w.-]+)$/.exec(req.get('authorization'))?.[1]
      const identify = r.admin ? adminAuth.authenticate : authenticate
      const user = r.roles.length ? identify(db, token) : null
      req.refusal = (status) => {
        db.prepare('INSERT INTO audit(actor_id,admin_id,action,request_id) VALUES(?,?,?,?)').run(
          r.admin ? null : (user?.id ?? null),
          r.admin ? (user?.id ?? null) : null,
          'denied.' + status + '.' + r.id,
          req.id ?? null,
        )
      }
      if (r.roles.length && !user) fail(401, 'NO_SESSION', 'Entre novamente.')
      if (user && !r.roles.includes(user.role)) fail(403, 'FORBIDDEN', 'Acesso negado.')
      if (!r.admin) require('./operating-policy').allowed(db,user,r.path,fail)
      if (r.body && !req.is('application/json')) fail(415, 'JSON_REQUIRED', 'Envie JSON.')
      const params = input(r.params, req.params)
      const query = input(r.query ?? z.strictObject({}), req.query)
      const body = input(r.body ?? z.strictObject({}), req.body === undefined ? {} : req.body)
      let event
      const context = {
        params,
        query,
        body,
        db,
        adminAuth,
        metrics: app.locals.metrics,
        requestId: req.id ?? null,
        user,
        token,
        fail,
        notify: (kind) => {
          event = kind
        },
      }
      let data
      if (['/login', '/logout'].includes(r.path)) {
        data = r.output.parse(await r.handle(context))
      } else {
        if (r.prepare) context.prepared = await r.prepare(context)
        data = transaction(db, () => {
          if (r.admin && r.roles.length && !identify(db, token)) fail(401, 'NO_SESSION', 'Entre novamente.')
          // Até após expiração, a pessoa pode encerrar o próprio vínculo.
          const leaving = r.path === '/children/:childId/links/:userId' && params.userId === user.id &&
            db.prepare('SELECT 1 FROM links WHERE user_id=? AND child_id=? AND revoked_at IS NULL')
              .get(user.id, params.childId)
          if (params.childId && !leaving && !linked(db, user, params.childId))
            fail(404, 'NO_LINK', 'Recurso indisponível.')
          const value = r.output.parse(r.handle(context))
          // PATCH usa ações enumeradas no contrato. Nunca registrar texto livre ou código de convite.
          const detail = context.auditAction ?? (r.method === 'patch' ? body.action : null)
          const action = detail ? r.id + '.' + detail : r.id
          const resource =
            context.auditResource ??
            params.reportId ??
            params.appointmentId ??
            params.groupId ??
            params.orgId ??
            value.id ??
            params.childId ??
            null
          const target =
            context.auditTarget ?? params.userId ?? (params.orgId ? params.childId : null) ?? null
          db.prepare(
            'INSERT INTO audit(actor_id,admin_id,action,resource_id,target_id,request_id) VALUES(?,?,?,?,?,?)',
          ).run(
            r.admin ? null : context.user.id,
            r.admin ? context.user.id : null,
            action,
            resource,
            target,
            req.id ?? null,
          )
          return value
        })
      }
      res.json({ data })
      if (event || context.refreshSockets || r.path === '/logout' || r.method === 'delete')
        events(params.childId, event)
    })
  }
  return { contract, routes }
}

function handleError(error, req, res, next) {
  if (res.headersSent) return next(error)
  let status = 500,
    code = 'INTERNAL',
    message = 'Não foi possível concluir a operação.'
  if (error instanceof Failure) ({ status, code, message } = error)
  else if (error.type === 'entity.too.large') {
    status = 413
    code = 'TOO_LARGE'
    message = 'Envie até 32 KiB.'
  } else if (error.status === 400 || error.status === 415) {
    status = error.status
    code = 'INVALID_INPUT'
    message = 'Confira o formato da requisição.'
  } else if (error.errcode === 5) {
    status = 503
    code = 'BUSY'
    message = 'Serviço ocupado. Tente novamente.'
  }
  if ([400, 401, 403, 404, 409, 415].includes(status) && req.refusal) {
    try {
      req.refusal(status)
    } catch {
      console.error(JSON.stringify({ requestId: req.id, code: 'AUDIT_FAILED' }))
    }
  }
  if (status >= 500) console.error(JSON.stringify({ requestId: req.id, status, code }))
  res.status(status).json({ error: { code, message }, requestId: req.id })
}
module.exports = { mount, handleError, linked, fail }
