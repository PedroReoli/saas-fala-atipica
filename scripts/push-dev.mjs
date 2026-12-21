import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
const branch = 'codex/fala-atipica-product'
const ref = 'refs/heads/' + branch
const repo = 'github.com/PedroReoli/saas-fala-atipica'
const target = 'git@' + repo.replace('/', ':') + '.git'
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
export function plan(read = git) {
  const url = read('remote', 'get-url', '--push', 'origin')
  if (![target, 'https://' + repo + '.git', 'https://' + repo].includes(url))
    throw Error('Confira o destino origin do FalaAtípica.')
  if (read('symbolic-ref', '--short', 'HEAD') !== branch) throw Error('Use a branch ' + branch + '.')
  if (read('status', '--porcelain')) throw Error('Revise e faça commit das alterações antes de publicar.')
  const head = read('rev-parse', '--verify', 'HEAD')
  if (!/^[0-9a-f]{40}$/.test(head)) throw Error('Revisão inválida.')
  return ['push', '--porcelain', '--no-follow-tags', target, head + ':' + ref]
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const action = process.argv[2]
  if (process.argv.length !== 3 || !['--check', '--publish'].includes(action))
    throw Error('Informe --check ou --publish.')
  const args = plan()
  if (action === '--check') console.log('Prévia sem envio', ...args)
  else execFileSync('git', args, { stdio: 'inherit', env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } })
}
