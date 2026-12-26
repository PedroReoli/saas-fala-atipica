import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const read = file => readFileSync(join(root, file), 'utf8')
const files = new Set(execFileSync('git', [
  'ls-files', '-z', '--cached', '--others', '--exclude-standard',
], { cwd: root, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }).split('\0').filter(Boolean))
const paths = new Set(['.'])
const manifests = new Map()
const docs = new Map()
const entryPoints = ['AI.md', 'CLAUDE.md', 'CURSOR.md', 'GEMINI.md', '.cursorrules']
for (const file of files) {
  if (!existsSync(join(root, file))) continue
  for (let path = file; !paths.has(path); path = posix.dirname(path)) paths.add(path)
  if (/^(Apps\/[^/]+\/)?package\.json$/.test(file)) {
    manifests.set(posix.dirname(file), JSON.parse(read(file)).scripts ?? {})
  }
  if (entryPoints.includes(file) || /^(README|TODO|AGENTS|\.old-archives\/README|(?:\.docs|\.SPRINTS|Apps|scripts|deploy)\/.+)\.md$/i.test(file)) {
    docs.set(file, read(file).split(/\r?\n/))
  }
}

// Títulos ATX dos guias ativos, inclusive seções repetidas e acentuadas.
const anchors = new Map()
for (const [file, lines] of docs) {
  const ids = new Set()
  let fenced = false
  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced
    if (fenced || !/^#{1,6}\s/.test(line)) continue
    const slug = line.replace(/^#+\s+/, '').trim().toLowerCase()
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, '').replace(/ /g, '-')
    let id = slug
    for (let i = 1; ids.has(id); i++) id = slug + '-' + i
    ids.add(id)
  }
  anchors.set(file, ids)
}

let links = 0, fragments = 0, commands = 0
const errors = []
const linksByFile = new Map()
for (const file of [...entryPoints, 'README.md', 'TODO.md', 'AGENTS.md', 'Apps/README.md', 'scripts/README.md', 'deploy/README.md', '.docs/README.md', '.SPRINTS/README.md']) {
  if (!docs.has(file)) errors.push('Guia obrigatório ausente ou com caixa divergente em ' + file)
}
for (const [file, lines] of docs) {
  let fenced = false
  const targets = new Set()
  linksByFile.set(file, targets)
  lines.forEach((line, index) => {
    const fail = reason => errors.push(file + ':' + (index + 1) + ' ' + reason)
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced
    const prose = fenced ? '' : line.replace(/`[^`]*`/g, '')
    for (const [, url] of prose.matchAll(/\]\(([^)]+)\)/g)) {
      if (/^(?:[a-z][\w+.-]*:|\/\/)/i.test(url)) continue
      links++
      try {
        const [raw, hash] = url.split('#')
        const path = decodeURIComponent(raw.split('?')[0])
        const target = !path ? file : posix.join(path.startsWith('/') ? '.' : posix.dirname(file), path).replace(/\/$/, '')
        targets.add(target)
        if (!paths.has(target)) fail('Caminho ausente ou caixa divergente em ' + url)
        else if (hash && anchors.has(target)) {
          fragments++
          if (!anchors.get(target).has(decodeURIComponent(hash))) fail('Seção ausente em ' + url)
        }
      } catch (error) {
        if (!(error instanceof URIError)) throw error
        fail('Codificação inválida em ' + url)
      }
    }

    // Os comandos são relativos à raiz. Para um pacote, documentar --prefix Apps/<nome>.
    for (const [, prefix, name, alias] of line.matchAll(/\bnpm\s+(?:--prefix[=\s]+["']?([\w./\\-]+)["']?\s+)?(?:run(?:-script)?\s+([\w:.-]+)|((?:test|start|restart|stop)\b))/g)) {
      commands++
      const dir = posix.normalize((prefix || '.').replaceAll('\\', '/')).replace(/\/$/, '')
      const script = name || alias
      if (!Object.hasOwn(manifests.get(dir) ?? {}, script)) fail('Script ausente em ' + dir + ' → ' + script)
    }
  })
}

for (const entry of entryPoints) {
  if (!linksByFile.get(entry)?.has('AGENTS.md')) errors.push(entry + ' deve apontar para AGENTS.md')
}

// Guias e scripts aparecem no índice local. Cada índice aparece no da pasta anterior.
for (const file of files) {
  if (!paths.has(file) || !/^(?:\.docs\/.+\.md|scripts\/.+\.(?:md|[cm]?js))$/.test(file)) continue
  if (file === '.docs/README.md' || file === 'scripts/README.md') continue
  const dir = posix.dirname(file)
  const index = posix.join(dir, 'README.md')
  const parent = file === index ? posix.join(posix.dirname(dir), 'README.md') : index
  if (!linksByFile.get(parent)?.has(file)) errors.push(parent + ' deve incluir ' + file)
}

for (const error of errors) console.error(error)
console.log(docs.size, 'guias,', links, 'links locais,', fragments, 'seções,', commands, 'comandos npm,', errors.length, 'falhas')
if (errors.length) process.exitCode = 1
