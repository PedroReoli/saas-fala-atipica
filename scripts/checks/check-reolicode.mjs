import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { posix } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'

const root = fileURLToPath(new URL('../../', import.meta.url))
const ts = createRequire(new URL('../../Apps/site/package.json', import.meta.url))('typescript')
const apps = ['api', 'Kids', 'Tutors', 'Pro', 'Institution', 'Admin', 'site', 'shared']
const web = new Set(['Pro', 'Institution', 'Admin'])
const extensions = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs']
const appOf = file => file.startsWith('Apps/') ? file.split('/')[1] : null

function imports(file, text) {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest)
  const names = new Set()
  function visit(node) {
    let specifier
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) specifier = node.moduleSpecifier
    if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
      (ts.isIdentifier(node.expression) && node.expression.text === 'require'))) specifier = node.arguments[0]
    if (specifier && ts.isStringLiteralLike(specifier)) names.add(specifier.text)
    ts.forEachChild(node, visit)
  }
  visit(source)
  return names
}

function localPath(file, name) {
  if (name.startsWith('@/')) {
    const base = appOf(file) === 'Tutors' && name.startsWith('@/assets/') ? '' : 'src'
    return posix.join('Apps', appOf(file), base, name.slice(2))
  }
  return name.startsWith('.') ? posix.join(posix.dirname(file), name) : null
}

function detectCycles(graph, errors) {
  const visited = new Set()
  const path = []
  function walk(file) {
    if (path.includes(file)) {
      errors.push('Ciclo · ' + [...path.slice(path.indexOf(file)), file].join(' → '))
      return
    }
    if (visited.has(file)) return
    visited.add(file)
    path.push(file)
    for (const target of graph.get(file)) walk(target)
    path.pop()
  }
  for (const file of graph.keys()) walk(file)
}

export function inspect(files) {
  const graph = new Map()
  const errors = []
  const reviews = []
  const consumers = new Set()
  for (const [file, text] of files) {
    const lines = text.split('\n').length - Number(text.endsWith('\n'))
    if (lines >= 750) reviews.push({ file, lines })
    if (apps.includes(appOf(file)) && extensions.includes(posix.extname(file)) &&
        !/\/(tests?|scripts)\/|\.config\.|\.d\.ts$/.test(file)) graph.set(file, new Set())
  }
  for (const [file, edges] of graph) {
    for (const name of imports(file, files.get(file))) {
      const target = localPath(file, name)
      if (!target) continue
      if (file.startsWith('Apps/api/src/core/') && target.startsWith('Apps/api/src/') &&
          !target.startsWith('Apps/api/src/core/')) {
        errors.push('Núcleo da API depende de domínio · ' + file + ' → ' + target)
      }
      if (appOf(file) !== appOf(target)) {
        if (web.has(appOf(file)) && (target === 'Apps/shared/web' || target.startsWith('Apps/shared/web/'))) consumers.add(appOf(file))
        else errors.push('Fronteira · ' + file + ' → ' + target)
      }
      const candidates = [target, ...extensions.flatMap(ext => [target + ext, target + '/index' + ext])]
      const match = candidates.find(item => graph.has(item))
      if (match) edges.add(match)
      else if (!posix.extname(target) || extensions.includes(posix.extname(target)))
        errors.push('Módulo local não resolvido · ' + file + ' → ' + name)
    }
  }
  detectCycles(graph, errors)
  const modules = Object.fromEntries(apps.map(app => [app, [...graph.keys()].filter(f => appOf(f) === app).length]))
  const edges = [...graph.values()].reduce((total, targets) => total + targets.size, 0)
  return { modules, edges, consumers: [...consumers].sort(), reviews, errors }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const paths = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
    { cwd: root, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }).split('\0')
  const files = new Map()
  for (const file of paths) {
    if (/^(?:Apps\/|auto\/|scripts\/|deploy\/|\.SPRINTS\/|[^/]+$)/.test(file) &&
        /\.(?:[cm]?[jt]sx?|css|py|sql|sh|bat|cmd|ps1|html)$/.test(file) && existsSync(root + file))
      files.set(file, readFileSync(root + file, 'utf8'))
  }
  const report = inspect(files)
  for (const [app, count] of Object.entries(report.modules)) {
    if (!count) report.errors.push('Pacote ausente · ' + app)
  }
  console.log(JSON.stringify(report, null, 2))
  if (report.errors.length) process.exitCode = 1
}
