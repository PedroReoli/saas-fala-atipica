const { z } = require('zod')
const feature = z.enum(['team', 'reports', 'care-plan', 'studio'])

function maintenance(db, now = Date.now()) {
  return !!db.prepare('SELECT 1 FROM operating_policy WHERE starts_at<=? AND ends_at>?').get(now, now)
}
function allowed(db, user, path, fail) {
  if (
    path === '/logout' ||
    path === '/privacy' ||
    path.startsWith('/permissions') ||
    path.endsWith('/links/:userId')
  )
    return
  if (maintenance(db)) fail(503, 'MAINTENANCE', 'Manutenção em andamento. Tente novamente mais tarde.')
  if (user?.role !== 'pro') return
  const key = path.split('/').find((segment) => feature.options.includes(segment))
  if (key && db.prepare('SELECT 1 FROM license_switches WHERE pro_id=? AND feature=?').get(user.id, key))
    fail(403, 'DISABLED', 'Recurso indisponível nesta licença.')
}

module.exports = { feature, allowed, maintenance }
