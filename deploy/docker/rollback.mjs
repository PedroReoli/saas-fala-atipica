// Somente metadados por stdin. Sem daemon, volumes, conexão ao banco ou execução de comandos.
import { createHash } from 'node:crypto'
import { lstatSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = fileURLToPath(new URL('../../Apps/api/migrations/', import.meta.url))
const digest = (value) => createHash('sha256').update(value).digest('hex')
function check(condition, message) {
  if (!condition) throw Error(message)
}
const idPattern = /^sha256:[0-9a-f]{64}$/
const tagPattern = /^v?(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})$/
const domainPattern = /^(localhost|(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63})$/

export function schema(rows) {
  check(Array.isArray(rows) && rows.length > 0, 'Falta histórico das migrações.')
  const history = rows.map(({ version, name, checksum }, i) => {
    const parts = typeof name === 'string' && /^(\d+)[-_][\w-]+\.sql$/.exec(name)
    check(
      version === i + 1 &&
        parts &&
        Number(parts[1]) === version &&
        typeof checksum === 'string' &&
        /^[a-f0-9]{64}$/.test(checksum),
      'Histórico inválido, incompleto ou fora de ordem.',
    )
    return [version, name, checksum]
  })
  return { version: rows.length, sha256: digest(JSON.stringify(history)) }
}
export function localRows() {
  return readdirSync(root)
    .filter((name) => name.endsWith('.sql'))
    .map((name) => {
      const path = join(root, name)
      check(lstatSync(path).isFile(), 'Arquivo de migração inválido.')
      return {
        name,
        version: Number.parseInt(name, 10),
        checksum: digest(readFileSync(path, 'utf8').replaceAll('\r\n', '\n')),
      }
    })
    .sort((a, b) => a.version - b.version)
}
function release(tag, domain) {
  check(typeof tag === 'string' && tagPattern.test(tag), 'Exige uma etiqueta de versão estável, como v1.2.3.')
  check(typeof domain === 'string' && domain.length <= 235 && domainPattern.test(domain), 'Domínio inválido.')
  return tag.replace(/^v/, '').split('.').map(Number)
}
function imagePair(images, tag) {
  check(Array.isArray(images), 'Falta inventário de imagens locais.')
  const pair = ['fala-api', 'fala-web'].map((repo) => {
    const matches = images.filter(
      (image) => Array.isArray(image.RepoTags) && image.RepoTags.includes(repo + ':' + tag),
    )
    check(matches.length === 1, 'Imagem ausente ou etiqueta ambígua.')
    const { Id, Os, Architecture } = matches[0]
    check(
      typeof Id === 'string' &&
        idPattern.test(Id) &&
        Os === 'linux' &&
        typeof Architecture === 'string' &&
        /^[a-z0-9_]{2,24}$/.test(Architecture),
      'ID ou plataforma de imagem inválida.',
    )
    return { id: Id, platform: Os + '/' + Architecture }
  })
  check(pair[0].id !== pair[1].id && pair[0].platform === pair[1].platform, 'Par de imagens inconsistente.')
  return { api: pair[0].id, web: pair[1].id, platform: pair[0].platform }
}
export function manifest(tag, domain, images) {
  release(tag, domain)
  return { tag, domain, ...imagePair(images, tag), schema: schema(localRows()) }
}

export function plan({ current, target, images, running, database, backup }, now = Date.now()) {
  const a = release(current.tag, current.domain)
  const b = release(target.tag, target.domain)
  const first = a.findIndex((n, i) => n !== b[i])
  check(first >= 0 && a[first] > b[first], 'O destino precisa ser uma versão anterior.')
  check(current.domain === target.domain, 'Domínios distintos. Revise origens, certificados e configuração.')
  const live = schema(database)
  for (const item of [current, target]) {
    const pair = imagePair(images, item.tag)
    check(
      pair.api === item.api && pair.web === item.web && pair.platform === item.platform,
      'As imagens locais divergem do manifesto de publicação.',
    )
    check(
      live.version === item.schema?.version && live.sha256 === item.schema.sha256,
      'Esquema incompatível. Exige um plano separado de recuperação e reconciliação.',
    )
  }
  check(current.platform === target.platform, 'Plataformas incompatíveis.')
  check(
    running?.api === current.api && running?.web === current.web && running?.snapshots === current.api,
    'Os serviços ativos divergem da versão de origem.',
  )
  check(
    current.api !== target.api || current.web !== target.web,
    'Mesmo par de imagens. Não há mudança de executável.',
  )
  const verified = Date.parse(backup?.verifiedAt)
  check(
    Number.isFinite(verified) &&
      new Date(verified).toISOString() === backup.verifiedAt &&
      verified <= now &&
      now - verified <= 86400000 &&
      backup.schemaSha256 === live.sha256,
    'Informe uma cópia verificada nas últimas 24 horas com o mesmo esquema.',
  )
  return {
    status: 'revisao-manual',
    applied: false,
    from: current.tag,
    to: target.tag,
    schema: live,
    destination: { api: target.api, web: target.web },
    review: [
      'Reconfirmar IDs e congelar gravações antes da janela autorizada.',
      'Verificar cópia independente, chaves, compatibilidade de configuração e clientes.',
      'Ensaiar a versão anterior em cópia isolada e obter aprovação do responsável.',
      'Após eventual troca, conferir saúde, HTTPS, WSS, sessões, fila e cópias.',
    ],
  }
}

async function input() {
  const parts = []
  let size = 0
  for await (const block of process.stdin) {
    size += block.length
    check(size <= 2 * 1024 * 1024, 'Entrada excede 2 MiB.')
    parts.push(block)
  }
  try {
    return JSON.parse(Buffer.concat(parts).toString('utf8'))
  } catch {
    throw Error('Entrada JSON inválida.')
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [action, ...args] = process.argv.slice(2)
    check(
      (action === 'manifest' && args.length === 2) || (action === 'plan' && args.length === 0),
      'Use manifest <versão> <domínio> ou plan com JSON pela entrada padrão.',
    )
    const data = await input()
    const result = action === 'manifest' ? manifest(args[0], args[1], data) : plan(data)
    process.stdout.write(JSON.stringify(result, null, 2) + '\n')
  } catch (error) {
    console.error(
      'Planejamento bloqueado.',
      error instanceof TypeError ? 'Estrutura de entrada inválida.' : error.message,
    )
    process.exitCode = 1
  }
}
