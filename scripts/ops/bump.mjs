import { lstatSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'

export const increments = { patch: 'Correção', minor: 'Funcionalidade', major: 'Versão principal' }
export function nextVersion(current, increment) {
  const index = ['major', 'minor', 'patch'].indexOf(increment)
  if (index < 0 || typeof current !== 'string' || !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(current))
    throw Error('Use uma versão estável e patch, minor ou major.')
  const parts = current.split('.').map(Number)
  if (parts.some((n) => !Number.isSafeInteger(n + 1))) throw Error('Versão fora do intervalo.')
  parts[index]++
  return parts.fill(0, index + 1).join('.')
}
export function bump({ app, increment, confirmed }) {
  if (
    !/^[a-zA-Z]+$/.test(app) ||
    !lstatSync('Apps').isDirectory() ||
    !lstatSync(join('Apps', app)).isDirectory()
  )
    throw Error('Diretório inválido.')
  const files = ['package.json', 'package-lock.json']
  if (['Kids', 'Tutors'].includes(app)) files.push('app.json')
  const changes = files.map((name) => {
    const path = join('Apps', app, name)
    const info = lstatSync(path)
    if (!info.isFile() || info.nlink !== 1) throw Error('Manifesto inválido.')
    const raw = readFileSync(path, 'utf8')
    return { path, raw, data: JSON.parse(raw), mode: info.mode, tmp: path + '.' + randomUUID() + '.tmp' }
  })
  const [pkg, lock, expo] = changes.map((x) => x.data)
  const old = pkg.version
  const version = nextVersion(old, increment)
  if (
    old !== lock.version ||
    lock.packages?.['']?.version !== old ||
    pkg.name !== lock.name ||
    pkg.name !== lock.packages[''].name
  )
    throw Error('Manifestos divergentes. Verifique o lockfile.')
  pkg.version = lock.version = lock.packages[''].version = version
  if (expo) {
    if (expo.expo?.version !== old) throw Error('Versão Expo divergente.')
    const { android, ios } = expo.expo
    const code = android.versionCode ?? 1
    const build = ios.buildNumber ?? '1'
    if (
      !Number.isInteger(code) ||
      code < 1 ||
      code >= 2100000000 ||
      !/^\d{1,9}$/.test(build) ||
      Number(build) >= 999999999
    )
      throw Error('Confira os números de build nativo.')
    android.versionCode = code + 1
    ios.buildNumber = String(Number(build) + 1)
    expo.expo.version = version
    console.log('Android', android.versionCode, '· iOS', ios.buildNumber)
  }
  console.log(app, old, '→', version)
  if (!confirmed) {
    console.log('Prévia. Confirme com --confirm.')
    return
  }
  const replaced = []
  try {
    for (const f of changes) {
      const newline = f.raw.includes('\r\n') ? '\r\n' : '\n'
      writeFileSync(f.tmp, (JSON.stringify(f.data, null, 2) + '\n').replaceAll('\n', newline), {
        flag: 'wx',
        mode: f.mode,
      })
    }
    for (const f of changes) {
      if (readFileSync(f.path, 'utf8') !== f.raw) throw Error('Arquivo mudou durante a operação.')
      renameSync(f.tmp, f.path)
      replaced.push(f)
    }
  } catch (e) {
    for (const f of replaced) writeFileSync(f.path, f.raw, { mode: f.mode })
    throw e
  } finally {
    for (const f of changes) rmSync(f.tmp, { force: true })
  }
  console.log('Versão atualizada localmente. Revise o diff e confirme a revisão Git antes de gerar o pacote.')
}
