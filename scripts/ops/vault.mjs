import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import {
  appendFileSync,
  createReadStream,
  createWriteStream,
  linkSync,
  lstatSync,
  mkdtempSync,
  openSync,
  readFileSync,
  readSync,
  realpathSync,
  closeSync,
  rmSync,
} from 'node:fs'
import { basename, join, relative, isAbsolute, sep } from 'node:path'
import { pipeline } from 'node:stream/promises'
import maintenance from '../../Apps/api/src/core/maintenance.js'

const magic = Buffer.from('FALA01')
const headerSize = magic.length + 12
const tagSize = 16
export function readKey() {
  const path = process.env.FALA_BACKUP_KEY_FILE
  if (!path || !isAbsolute(path))
    throw Error('Defina FALA_BACKUP_KEY_FILE com caminho absoluto fora do projeto.')
  const stat = lstatSync(path)
  const rel = relative(realpathSync('.'), realpathSync(path))
  if (
    (!rel.startsWith('..' + sep) && !isAbsolute(rel)) ||
    !stat.isFile() ||
    stat.nlink !== 1 ||
    stat.size !== 32 ||
    (process.platform !== 'win32' && (stat.mode & 0o077) !== 0)
  )
    throw Error('A chave exige 32 bytes binários em arquivo privado fora do projeto.')
  return readFileSync(path)
}
async function temporary(dir, task) {
  const work = mkdtempSync(join(dir, '.private-'))
  try {
    return await task(work)
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
}
export async function seal(source, directory, key) {
  return temporary(directory, async (work) => {
    const snapshot = await maintenance.createBackup(source, work)
    const name = basename(snapshot.filename) + '.enc'
    const output = join(work, name)
    const iv = randomBytes(12)
    const cipher = createCipheriv('aes-256-gcm', key, iv)
    const header = Buffer.concat([magic, iv])
    cipher.setAAD(Buffer.concat([header, Buffer.from(name)]))
    appendFileSync(output, header, { mode: 0o600, flag: 'wx' })
    await pipeline(createReadStream(snapshot.filename), cipher, createWriteStream(output, { flags: 'a' }))
    appendFileSync(output, cipher.getAuthTag())
    await recover(output, work, key, true)
    const filename = join(directory, name)
    linkSync(output, filename)
    return { ...snapshot, filename }
  })
}

export async function recover(source, directory, key, verifyOnly = false) {
  const encrypted = source.endsWith('.enc')
  const name = basename(source)
  const plain = encrypted ? name.slice(0, -4) : name
  maintenance.parseBackupName(plain)
  maintenance.checkFiles(source, { standalone: true })
  return temporary(directory, async (work) => {
    let snapshot = source
    if (encrypted) {
      const size = lstatSync(source).size
      if (size <= headerSize + tagSize) throw Error('Cópia incompleta.')
      const header = Buffer.alloc(headerSize),
        tag = Buffer.alloc(tagSize)
      const fd = openSync(source, 'r')
      try {
        if (
          readSync(fd, header, 0, headerSize, 0) !== headerSize ||
          !header.subarray(0, magic.length).equals(magic) ||
          readSync(fd, tag, 0, tagSize, size - tagSize) !== tagSize
        )
          throw Error('Formato inválido.')
      } finally {
        closeSync(fd)
      }
      const cipher = createDecipheriv('aes-256-gcm', key, header.subarray(magic.length), {
        authTagLength: tagSize,
      })
      cipher.setAAD(Buffer.concat([header, Buffer.from(name)]))
      cipher.setAuthTag(tag)
      snapshot = join(work, plain)
      await pipeline(
        createReadStream(source, { start: headerSize, end: size - tagSize - 1 }),
        cipher,
        createWriteStream(snapshot, { flags: 'wx', mode: 0o600 }),
      )
    }
    const restored = await maintenance.restoreBackup(snapshot, verifyOnly ? work : directory)
    if (verifyOnly) {
      maintenance.status(restored.filename)
      return { version: restored.version, counts: restored.counts, verified: true }
    }
    return restored
  })
}
