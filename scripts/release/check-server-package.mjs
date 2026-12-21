import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { cpSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export async function checkServerPackage(payload) {
  const dir = mkdtempSync(join(tmpdir(), 'fala-server-'))
  try {
    cpSync(payload, dir, { recursive: true })
    execFileSync(
      process.execPath,
      [process.env.npm_execpath, 'ci', '--omit=dev', '--ignore-scripts', '--no-audit', '--no-fund'],
      {
        cwd: dir,
        stdio: 'inherit',
        timeout: 180_000,
      },
    )
    const local = createRequire(join(dir, 'server.js'))
    const { createService } = local('./server')
    const db = local('./src/core/db').openDatabase(':memory:')
    try {
      const files = readdirSync('Apps/api/migrations')
        .filter((name) => name.endsWith('.sql'))
        .sort()
      assert.deepEqual(
        db
          .prepare('SELECT name FROM schema_migrations')
          .all()
          .map((row) => row.name)
          .sort(),
        files,
      )
      const { server, io } = createService(db)
      try {
        await once(server.listen(0, '127.0.0.1'), 'listening')
        const read = async (path) => {
          const result = await fetch('http://127.0.0.1:' + server.address().port + '/api/' + path, {
            redirect: 'error',
            signal: AbortSignal.timeout(5000),
          })
          assert.equal(result.status, 200)
          return result.json()
        }
        assert.equal((await read('health')).status, 'online')
        const { paths } = await read('docs.json')
        assert.ok(Object.keys(paths).length)
        console.log('API empacotada OK ·', files.length, 'migrações e', Object.keys(paths).length, 'caminhos')
      } finally {
        await io.close()
      }
    } finally {
      db.close()
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
