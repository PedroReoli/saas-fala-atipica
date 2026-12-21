import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const cwd = fileURLToPath(new URL('../../', import.meta.url))
const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' })
const tracked = new Set(git('ls-files', '-z').split('\0').filter(Boolean))
const folded = new Map()
for (const name of tracked) {
  const key = name.normalize('NFC').toLowerCase()
  assert(!folded.has(key), `Colisão de caixa: ${name} e ${folded.get(key)}`)
  folded.set(key, name)
}
for (const [file, field] of [
  ['rules/RULES-ROUTER.json', 'regras'],
  ['SKILLS-ROUTER.json', 'skills'],
]) {
  const router = JSON.parse(readFileSync(new URL('../../.agents/' + file, import.meta.url), 'utf8'))
  assert.equal(router.total, router[field].length)
  for (const { arquivo } of router[field]) {
    assert(tracked.has(arquivo), `Caminho ausente ou caixa divergente: ${arquivo}`)
    assert(readFileSync(new URL('../../' + arquivo, import.meta.url), 'utf8').trim())
  }
  console.log(router.total, field)
}

const ignored = ['.privado/test', '.agents/memory/test', 'Apps/api/.env',
  'Apps/Apps/logs/test.json', 'Apps/logs/test.json', 'site/.env', 'Apps/Pro/.env.local',
  'backups/test.sql', 'Apps/Kids/test.jks']
const examples = ['api','Kids','Tutors','Pro','site'].map(app => 'Apps/' + app + '/.env.example')
const matches = git('check-ignore', '--no-index', '--', ...ignored, ...examples)
assert.deepEqual(matches.trim().split(/\r?\n/), ignored)
for (const path of ignored) assert(!tracked.has(path), path)
console.log('Exclusões e modelos conferidos')
