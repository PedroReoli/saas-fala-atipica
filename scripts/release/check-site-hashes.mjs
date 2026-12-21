import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { verifyArtifact } from '../ops/build.mjs'
const revision = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
const hashes = []
for (const item of readdirSync('artifacts')) {
  if (!item.startsWith('site-') || !item.includes('-dev-web-' + revision.slice(0, 12) + '-')) continue
  const dir = join('artifacts', item)
  const meta = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'))
  if (meta.revision !== revision || meta.app !== 'site' || meta.env !== 'dev')
    throw Error('Manifesto divergente')
  verifyArtifact(dir)
  hashes.push(meta.sha256)
}
if (hashes.length < 2 || new Set(hashes).size !== 1)
  throw Error('Gere ao menos dois builds idênticos na mesma pasta, revisão e configuração.')
console.log('Site reproduzido', hashes.length, hashes[0])
