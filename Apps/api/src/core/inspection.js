const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads')
const { DatabaseSync } = require('node:sqlite')

function inspect(db, kind) {
  if (kind === 'database') {
    if (
      db.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok' ||
      db.prepare('PRAGMA foreign_key_check').get()
    )
      throw Error('integrity')
    return db.prepare('SELECT count(*) n FROM schema_migrations').get().n
  }
  const guards = db
    .prepare(
      `SELECT count(*) n FROM sqlite_schema WHERE type='trigger' AND tbl_name='audit'
 AND name IN ('audit_no_update','audit_no_delete','audit_no_replace')`,
    )
    .get()
  if (guards.n !== 3) throw Error('guards')
  const { n, first, last } = db.prepare('SELECT count(*) n,min(id) first,max(id) last FROM audit').get()
  if (n && (first !== 1 || last !== n)) throw Error('gap')
  return n
}
if (!isMainThread && workerData?.inspection) {
  const db = new DatabaseSync(workerData.filename, { readOnly: true })
  try {
    db.exec('PRAGMA trusted_schema=OFF; PRAGMA busy_timeout=2000; BEGIN')
    parentPort.postMessage(inspect(db, workerData.inspection))
  } finally {
    db.close()
  }
}

function run(db, kind) {
  const filename = db.location()
  if (!filename) return Promise.resolve().then(() => inspect(db, kind))
  return new Promise((resolve, reject) => {
    const worker = new Worker(__filename, { workerData: { filename, inspection: kind }, env: {} })
    const timer = setTimeout(() => {
      void worker.terminate()
      reject(Error('timeout'))
    }, 30000)
    worker.once('error', reject)
    let responded = false
    worker.once('message', (count) => {
      responded = true
      resolve(count)
    })
    worker.once('exit', () => {
      clearTimeout(timer)
      if (!responded) reject(Error('worker exit'))
    })
  })
}
const queues = new WeakMap()
function queue(db) {
  if (queues.has(db)) return queues.get(db)
  const history = []
  let running = false
  async function work() {
    const next = history.find((item) => item.state === 'queued')
    if (running || !next) return
    running = true
    next.state = 'running'
    try {
      next.count = await run(db, next.kind)
      next.state = 'passed'
    } catch {
      next.state = 'failed'
      console.error(
        JSON.stringify({
          at: new Date().toISOString(),
          operation: 'inspection',
          kind: next.kind,
          requestId: next.id,
          result: 'failed',
        }),
      )
    } finally {
      running = false
      setImmediate(work)
    }
  }
  const instance = {
    history: () => history.slice().reverse(),
    add(kind, id) {
      if (history.some((item) => item.kind === kind && ['queued', 'running'].includes(item.state)))
        return false
      history.push({ kind, id, state: 'queued', at: new Date().toISOString(), count: null })
      if (history.length > 10) history.shift()
      setImmediate(work)
      return true
    },
  }
  queues.set(db, instance)
  return instance
}
module.exports = { queue }
