import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { join } from 'node:path'

export const projects = [
  '.',
  'Apps/api',
  'Apps/Admin',
  'Apps/Institution',
  'Apps/Kids',
  'Apps/Pro',
  'Apps/Tutors',
  'Apps/site',
  'scripts/browser',
]
const root = fileURLToPath(new URL('../../', import.meta.url))

function integrity(sri) {
  if (!sri) return []
  const match = /^sha(256|384|512)-([a-zA-Z0-9+/]+=*)$/.exec(sri)
  if (!match) throw Error('Formato de integridade desconhecido.')
  const bytes = Buffer.from(match[2], 'base64')
  if (bytes.length * 8 !== Number(match[1]) || bytes.toString('base64') !== match[2])
    throw Error('Integridade inválida.')
  return [{ alg: 'SHA-' + match[1], content: bytes.toString('hex') }]
}

export function inventory(path, raw) {
  const lock = JSON.parse(raw)
  if (lock.lockfileVersion !== 3 || !lock.packages?.['']?.name)
    throw Error('Lockfile incompatível em ' + path)
  const ref = 'project:' + path
  const contents = Object.keys(lock.packages)
    .filter(Boolean)
    .sort()
    .map((location) => {
      const dep = lock.packages[location]
      const name = dep.name ?? location.split('node_modules/').at(-1)
      if (
        !location.startsWith('node_modules/') ||
        dep.link ||
        !dep.version ||
        !/^(@[\w.-]+\/)?[\w.-]+$/.test(name)
      )
        throw Error('Componente incompatível em ' + path)
      const id = name.split('/').map(encodeURIComponent).join('/')
      return {
        'bom-ref': ref + ':' + location,
        type: 'library',
        name,
        version: dep.version,
        purl: 'pkg:npm/' + id + '@' + encodeURIComponent(dep.version),
        scope: dep.dev ? 'excluded' : dep.optional ? 'optional' : 'required',
        hashes: integrity(dep.integrity),
        properties: [
          { name: 'npm:location', value: location },
          { name: 'npm:dev', value: String(Boolean(dep.dev)) },
          { name: 'npm:optional', value: String(Boolean(dep.optional)) },
          ...(typeof dep.license === 'string' ? [{ name: 'npm:declared-license', value: dep.license }] : []),
        ],
      }
    })
  return {
    type: 'application',
    'bom-ref': ref,
    name: lock.packages[''].name,
    version: lock.packages[''].version,
    properties: [
      { name: 'fala:project', value: path },
      { name: 'fala:lock-sha256', value: createHash('sha256').update(raw).digest('hex') },
    ],
    components: contents,
  }
}

export function generate() {
  return {
    bomFormat: 'CycloneDX',
    specVersion: '1.5',
    version: 1,
    metadata: { component: { type: 'application', name: 'FalaAtípica' } },
    components: projects.map((path) => inventory(path, readFileSync(join(root, path, 'package-lock.json')))),
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  process.stdout.write(JSON.stringify(generate(), null, 2) + '\n')
