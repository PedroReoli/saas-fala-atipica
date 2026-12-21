const { z } = require('zod')
const { randomUUID } = require('node:crypto')
const { transaction } = require('../src/core/db')

const config = z.strictObject({
  patients: z.union([z.literal(0), z.literal(100), z.literal(500), z.literal(1000)]).default(0),
  fault: z.enum(['none', 'slow', 'unstable', 'down']).default('none'),
  days: z.int().min(0).max(365).default(0),
})

function populate(db, options) {
  const day = 86400000
  const now = Date.now()
  const date = (delta) => new Date(now + delta * day).toISOString()
  const add = db.prepare('INSERT INTO children(id,name) VALUES(?,?)')
  const link = db.prepare("INSERT INTO links(user_id,child_id) VALUES('pro-1',?)")
  const visit =
    db.prepare(`INSERT INTO appointments(id,child_id,pro_id,starts_at,ends_at,duration_minutes,state)
  VALUES(?,?,'pro-1',?,?,30,'finished')`)
  const attempt =
    db.prepare(`INSERT INTO attempts(id,child_id,actor_id,request_id,game,category,level,correct,wrong,seconds,played_at)
   VALUES(?,'child-1','kid-1',?,'palavras','Laboratório',1,?,?,60,?)`)
  transaction(db, () => {
    db.prepare("UPDATE pro_licenses SET expires_at=? WHERE pro_id='pro-1'").run(date(30 - options.days))
    if (!options.patients) return
    for (let i = 0; i < options.patients; i++) {
      const id = 'lab-' + String(i + 1).padStart(4, '0')
      add.run(id, 'Paciente de teste ' + String(i + 1).padStart(4, '0'))
      link.run(id)
      for (let month = 0; month < 6; month++) {
        // 1.000 atendimentos de meia hora distribuídos em 30 dias sintéticos.
        const start = now - ((month + 1) * 30 + options.days) * day + i * 1800000
        visit.run(randomUUID(), id, new Date(start).toISOString(), new Date(start + 1800000).toISOString())
      }
    }
    for (let i = 0; i < 180; i++)
      attempt.run(randomUUID(), randomUUID(), 10 - (i % 6), i % 6, date(-i - options.days))
  })
}
function faults(mode) {
  let count = 0
  return (req, res, next) => {
    if (!req.path.startsWith('/api/v1/') || req.path.endsWith('/login')) return next()
    if (mode === 'down' || (mode === 'unstable' && ++count % 3 === 0))
      return res
        .status(503)
        .json({
          error: { code: 'SANDBOX_FAULT', message: 'Indisponibilidade simulada antes da execução.' },
          requestId: randomUUID(),
        })
    if (mode === 'slow' || mode === 'unstable') {
      const timer = setTimeout(
        () => {
          if (!res.destroyed) next()
        },
        mode === 'slow' ? 1500 : 300,
      )
      res.once('close', () => clearTimeout(timer))
      return
    }
    next()
  }
}
module.exports = { config, populate, faults }
