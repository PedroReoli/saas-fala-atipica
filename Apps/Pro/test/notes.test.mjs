import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import test from 'node:test'
import { createService } from '../../api/server.js'
import { openDatabase } from '../../api/src/core/db.js'
import { createUser } from '../../api/src/core/identity.js'
import { ApiError, transport } from '../../shared/web/http.ts'
import { draftFor, readNotes, reconcile, saveNote } from '../src/clinical/NotesModel.ts'

const record = { id: 'a1', childId: 'c1', proId: 'p1' }
const first = { version: 0, text: 'Anotação sintética', reason: '' }
const row = {
  appointmentId: record.id,
  authorId: record.proId,
  createdAt: '2026-12-20T13:00:00.000Z',
  version: 1,
  text: first.text,
  reason: null,
}
const status = (code) => (error) => error instanceof ApiError && error.status === code

test('editor exige histórico íntegro, autor, atendimento, versão e conteúdo confirmados', async () => {
  for (const change of [
    { appointmentId: 'a2' },
    { authorId: 'p2' },
    { version: 2 },
    { reason: 'indevido' },
    { createdAt: 'ontem' },
    { text: '' },
    { extra: 'campo' },
  ]) {
    await assert.rejects(readNotes({ list: async () => [{ ...row, ...change }] }, record))
  }
  await assert.rejects(saveNote({ request: async () => row, list: async () => [] }, record, first))
  await assert.rejects(
    saveNote({ request: async () => ({ ...row, text: 'outro' }) }, record, first),
    /inconsistente/,
  )
  await assert.rejects(saveNote({}, record, { ...first, version: 1 }), /motivo/)
  await assert.rejects(saveNote({}, record, { ...first, text: '  ' }), /texto/)
  assert.throws(() => reconcile([], { ...first, version: 1 }), /desatualizado/)
  assert.equal(reconcile([row], first), 'confirmed')
  assert.equal(reconcile([row], { ...first, text: 'outro' }), 'conflict')
})

test(
  'grava, reabre após novo login e reconcilia correções concorrentes no servidor v1',
  { timeout: 30000 },
  async (t) => {
    const db = openDatabase(':memory:')
    const { server, io } = createService(db)
    t.after(async () => {
      await io.close()
      db.close()
    })
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const base = 'http://127.0.0.1:' + server.address().port + '/api'
    const password = randomUUID()
    for (const id of ['p1', 'p2', 't1']) {
      await createUser(db, {
        id,
        email: id + '@example.invalid',
        name: id,
        password,
        role: id === 't1' ? 'tutor' : 'pro',
      })
    }
    db.exec(`
    INSERT INTO pro_licenses(pro_id,status,expires_at,version) VALUES
      ('p1','active','2099-01-01T00:00:00.000Z',1),('p2','active','2099-01-01T00:00:00.000Z',1);
    INSERT INTO children VALUES ('c1','Exemplo');
    INSERT INTO links VALUES ('p1','c1',NULL),('p2','c1',NULL),('t1','c1',NULL);
    INSERT INTO appointments(id,child_id,pro_id,starts_at,ends_at,duration_minutes,state)
      VALUES ('a1','c1','p1','2026-12-20T13:00:00.000Z','2026-12-20T13:30:00.000Z',30,'started');
  `)
    async function login(id) {
      const { token } = await transport(base).request('/login', 'POST', {
        email: id + '@example.invalid',
        password,
      })
      return transport(base, token)
    }

    const author = await login('p1')
    assert.deepEqual(await readNotes(author, record), [])
    const persisted = await saveNote(author, record, first)
    assert.equal(persisted[0].text, first.text)
    await author.request('/logout', 'POST')
    await assert.rejects(readNotes(author, record), status(401))
    const current = await login('p1')
    assert.deepEqual(await readNotes(current, record), persisted)
    await assert.rejects(readNotes(await login('p2'), record), status(404))
    await assert.rejects(readNotes(await login('t1'), record), status(403))

    const correction = { ...draftFor(persisted[0]), text: 'Primeira correção', reason: 'Complemento' }
    const concurrent = { ...correction, text: 'Segunda correção', reason: 'Revisão independente' }
    const otherTab = await login('p1')
    const saved = await saveNote(current, record, correction)
    await assert.rejects(saveNote(otherTab, record, concurrent), status(409))
    const actual = await readNotes(otherTab, record)
    assert.equal(reconcile(actual, concurrent), 'conflict')
    assert.deepEqual(actual, saved)
    assert.equal(concurrent.version, 1)
    assert.equal(concurrent.reason, 'Revisão independente')

    const revised = { ...concurrent, version: actual[0].version }
    db.exec("CREATE TRIGGER fail_note BEFORE INSERT ON clinical_notes BEGIN SELECT RAISE(ABORT,'test'); END")
    await assert.rejects(saveNote(otherTab, record, revised), status(500))
    assert.equal(reconcile(await readNotes(otherTab, record), revised), 'unchanged')
    db.exec('DROP TRIGGER fail_note')
    const interrupted = {
      ...otherTab,
      request: async (...args) => {
        await otherTab.request(...args)
        throw new ApiError(0)
      },
    }
    await assert.rejects(saveNote(interrupted, record, revised), status(0))
    const checked = await readNotes(current, record)
    assert.equal(reconcile(checked, revised), 'confirmed')
    assert.deepEqual(
      checked.map((item) => item.version),
      [3, 2, 1],
    )
    assert.equal(checked[0].reason, revised.reason)
    assert.equal(checked[0].text, revised.text)
    assert.deepEqual(checked.slice(1), saved)
  },
)
