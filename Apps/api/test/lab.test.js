const { test } = require('node:test')
const assert = require('node:assert/strict')
const { openDatabase } = require('../src/core/db')
const { config, populate, faults } = require('../sandbox/lab')
test('cenários limitados de seis meses e expiração independente do relógio', (t) => {
  const db = openDatabase(':memory:')
  t.after(() => db.close())
  db.exec(`INSERT INTO users VALUES('pro-1','p@example.invalid','P','pro','x'),('kid-1','k@example.invalid','K','kid','x');
 INSERT INTO pro_licenses VALUES('pro-1','active','2099-01-01T00:00:00.000Z',1);
 INSERT INTO children VALUES('child-1','C');`)
  assert.equal(config.safeParse({ patients: 1001 }).success, false)
  assert.equal(config.safeParse({ fault: 'down', sql: 'SELECT 1' }).success, false)
  populate(db, config.parse({ patients: 1000, days: 31 }))
  assert.equal(db.prepare('SELECT count(*) n FROM appointments').get().n, 6000)
  assert.equal(db.prepare('SELECT count(*) n FROM attempts').get().n, 180)
  assert.equal(db.prepare('SELECT count(*) n FROM licensed_pros').get().n, 0)
  assert.equal(db.prepare('PRAGMA foreign_key_check').get(), undefined)
})
test('falha configurada é anterior à operação e mantém login e reset disponíveis', () => {
  let hits = 0
  const next = () => hits++
  const res = {
    status: (n) => {
      assert.equal(n, 503)
      return { json: () => {} }
    },
  }
  for (const path of ['/api/v1/login', '/sandbox/reset', '/api/v1/children'])
    faults('down')({ path }, res, next)
  assert.equal(hits, 2)
})
