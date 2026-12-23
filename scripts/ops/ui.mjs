import { createInterface } from 'node:readline'

const isTTY = Boolean(process.stdout.isTTY && !process.env.NO_COLOR)
const isInteractive = Boolean(process.stdin.isTTY && process.stdout.isTTY)
const trueColor = isTTY && (
  /truecolor|24bit/i.test(process.env.COLORTERM ?? '') ||
  Boolean(process.env.WT_SESSION)
)

const wrap = (open, close = '\x1b[0m') => text => (isTTY ? `${open}${text}${close}` : String(text))

// Paleta baseada na identidade FalaAtípica (navy #054776, blue #065c99, gold #fbc02d, green #43a047, red #e53935)
export const c = {
  reset: isTTY ? '\x1b[0m' : '',
  bold: wrap('\x1b[1m', '\x1b[22m'),
  dim: wrap('\x1b[2m', '\x1b[22m'),
  italic: wrap('\x1b[3m', '\x1b[23m'),
  brand: wrap(trueColor ? '\x1b[38;2;74;163;223m' : '\x1b[36m', '\x1b[39m'),
  navy: wrap(trueColor ? '\x1b[38;2;12;112;184m' : '\x1b[34m', '\x1b[39m'),
  gold: wrap(trueColor ? '\x1b[38;2;251;192;45m' : '\x1b[33m', '\x1b[39m'),
  green: wrap(trueColor ? '\x1b[38;2;67;160;71m' : '\x1b[32m', '\x1b[39m'),
  red: wrap(trueColor ? '\x1b[38;2;229;57;53m' : '\x1b[31m', '\x1b[39m'),
  muted: wrap(trueColor ? '\x1b[38;2;140;158;175m' : '\x1b[90m', '\x1b[39m'),
  selectedBg: wrap(trueColor ? '\x1b[48;2;14;47;74m' : '\x1b[44m', '\x1b[49m'),
}

export const supportsInteractive = () => isInteractive

export function clearScreen() {
  if (isInteractive) process.stdout.write('\x1b[H\x1b[2J')
}

export function stripAnsi(text) {
  return String(text).replace(/\x1b\[[0-9;]*m/g, '')
}

function padRightVisible(text, width) {
  const len = stripAnsi(text).length
  return len >= width ? text : text + ' '.repeat(width - len)
}

export function renderHeader(breadcrumb = []) {
  if (!isTTY) {
    console.log('\n' + (breadcrumb.length ? breadcrumb.join(' › ') : 'FalaAtípica | Operações locais'))
    return
  }
  const title = `${c.bold(c.brand('FalaAtípica'))} ${c.muted('·')} ${c.bold('Operações locais')}`
  const trail = breadcrumb.length
    ? `  ${c.muted('›')}  ${c.gold(breadcrumb.join(' › '))}`
    : ''
  const line = `${title}${trail}`
  const innerWidth = Math.max(58, stripAnsi(line).length + 2)
  const border = '─'.repeat(innerWidth + 2)
  console.log('')
  console.log(c.navy(`╭${border}╮`))
  console.log(`${c.navy('│')} ${padRightVisible(line, innerWidth)} ${c.navy('│')}`)
  console.log(c.navy(`╰${border}╯`))
}

export function renderBox(title, rows, tone = 'brand') {
  if (!isTTY) {
    console.log(title)
    for (const row of rows) if (row) console.log(row)
    return
  }
  const color = c[tone] ?? c.brand
  const width = Math.max(46, stripAnsi(title).length, ...rows.map(r => stripAnsi(r).length)) + 2
  const border = '─'.repeat(width + 2)
  console.log('')
  console.log(color(`╭${border}╮`))
  console.log(`${color('│')} ${padRightVisible(c.bold(title), width)} ${color('│')}`)
  if (rows.length) {
    console.log(color(`├${border}┤`))
    for (const row of rows) {
      console.log(`${color('│')} ${padRightVisible(row, width)} ${color('│')}`)
    }
  }
  console.log(color(`╰${border}╯`))
}

export function badge(text, tone = 'muted') {
  const color = c[tone] ?? c.muted
  return color(text)
}

export function createLineReader() {
  const input = createInterface({ input: process.stdin, terminal: false })
  const lines = input[Symbol.asyncIterator]()
  return {
    async ask(message) {
      process.stdout.write(message)
      return (await lines.next()).value?.trim()
    },
    close() {
      input.close()
    },
  }
}

function renderInteractiveList({ title, breadcrumb, items, groups, selected, main, typed }) {
  clearScreen()
  renderHeader(breadcrumb)
  if (!isTTY) console.log('\n' + title)

  const nameWidth = Math.max(12, ...items.map(item => stripAnsi(item.label).length))
  const descWidth = Math.max(0, ...items.map(item => stripAnsi(item.description ?? '').length))
  let lastGroup = null

  items.forEach((item, index) => {
    if (groups && item.group && item.group !== lastGroup) {
      lastGroup = item.group
      console.log(`\n  ${c.bold(c.navy(item.group.toUpperCase()))}`)
    } else if (!groups && index === 0) {
      console.log('')
    }

    const active = index === selected
    const num = String(index + 1).padStart(2, '0')
    const pointer = active ? c.gold('▸') : ' '
    const numText = active ? c.bold(c.gold(num)) : c.muted(num)
    const labelText = padRightVisible(active ? c.bold(item.label) : item.label, nameWidth)
    const descText = item.description
      ? `  ${padRightVisible(c.muted(item.description), descWidth)}`
      : ''
    const metaText = item.meta ? `  ${item.meta}` : ''
    const row = ` ${pointer} ${numText}  ${labelText}${descText}${metaText}`
    console.log(active ? c.selectedBg(row) : row)
  })

  console.log('')
  const exitHint = main
    ? `${c.muted('00')} Sair`
    : `${c.muted('00')} Voltar ao início  ${c.muted('·')}  ${c.muted('S')} Sair`
  const keysHint = `${c.muted('↑↓')} navegar  ${c.muted('·')}  ${c.muted('Enter')} selecionar  ${c.muted('·')}  ${c.muted('01-' + String(items.length).padStart(2, '0'))} atalho  ${c.muted('·')}  ${exitHint}`
  console.log(`  ${keysHint}`)
  const prompt = typed ? `  ${c.gold('›')} ${typed}` : `  ${c.muted('›')} ${c.dim('digite o número ou use as setas')}`
  process.stdout.write(prompt)
}

function selectInteractive(options) {
  const { items } = options
  if (!items.length) return Promise.resolve('')

  return new Promise(resolve => {
    let selected = 0
    let typed = ''
    let done = false

    const finish = result => {
      if (done) return
      done = true
      process.stdin.off('data', onData)
      try {
        process.stdin.setRawMode(false)
      } catch {
        // Ignora caso o terminal já tenha saído de raw mode
      }
      process.stdin.pause()
      process.stdout.write('\x1b[?25h\x1b[?1049l')
      resolve(result)
    }

    const redraw = () => renderInteractiveList({ ...options, selected, typed })

    const submitTyped = () => {
      const value = typed.trim()
      if (!value) return finish(items[selected].value)
      if (/^s$/i.test(value) || /^q$/i.test(value)) return finish(null)
      if (/^0{1,2}$/.test(value)) return finish('')
      if (/^\d+$/.test(value)) {
        const idx = Number(value) - 1
        if (items[idx]) return finish(items[idx].value)
      }
      typed = ''
      redraw()
    }

    const onData = chunk => {
      const str = chunk.toString('utf8')
      if (str === '\u0003') return finish(null) // Ctrl+C
      if (str === '\u001b') {
        typed = ''
        return finish(options.main ? null : '')
      }
      if (str === '\r' || str === '\n') return submitTyped()
      if (str === '\u001b[A' || str === 'k' || str === 'K') {
        typed = ''
        selected = (selected - 1 + items.length) % items.length
        return redraw()
      }
      if (str === '\u001b[B' || str === 'j' || str === 'J') {
        typed = ''
        selected = (selected + 1) % items.length
        return redraw()
      }
      if (str === '\u007f' || str === '\b') {
        typed = typed.slice(0, -1)
        return redraw()
      }
      if (/^[sSqQ]$/.test(str) && !typed) return finish(null)
      if (/^[0-9]$/.test(str) && typed.length < 3) {
        typed += str
        const num = Number(typed)
        if (num >= 1 && num <= items.length) selected = num - 1
        return redraw()
      }
    }

    process.stdout.write('\x1b[?1049h\x1b[?25l')
    try {
      process.stdin.setRawMode(true)
    } catch {
      process.stdout.write('\x1b[?25h\x1b[?1049l')
      return resolve('')
    }
    process.stdin.resume()
    process.stdin.on('data', onData)
    redraw()
  })
}

export async function selectMenu({ title, breadcrumb = [], items, groups = false, main = false, reader }) {
  if (isInteractive) {
    return selectInteractive({ title, breadcrumb, items, groups, main })
  }
  console.log('\n' + title)
  items.forEach((item, i) => console.log(String(i + 1).padStart(2, '0'), item.plainLabel ?? item.label))
  console.log(main ? '00 Sair' : '00 Voltar ao início · S Sair')
  while (true) {
    const value = await reader.ask('Escolha o número > ')
    if (value === undefined || /^s$/i.test(value)) return null
    if (/^0{1,2}$/.test(value)) return ''
    if (/^\d+$/.test(value) && items[Number(value) - 1]) return items[Number(value) - 1].value
    console.log('Escolha um número da lista.')
  }
}

export async function confirmPrompt(message, reader) {
  if (!isInteractive) {
    return /^s(im)?$/i.test((await reader.ask(`${message} [s/N] `)) ?? '')
  }
  return new Promise(resolve => {
    process.stdout.write(`${c.bold(message)} ${c.muted('[')}${c.bold(c.gold('s'))}${c.muted('/')}${c.dim('N')}${c.muted(']')} `)
    let done = false
    const finish = answer => {
      if (done) return
      done = true
      process.stdin.off('data', onData)
      try {
        process.stdin.setRawMode(false)
      } catch {
        // Ignora
      }
      process.stdin.pause()
      console.log(answer ? c.green('sim') : c.muted('não'))
      resolve(answer)
    }
    const onData = chunk => {
      const str = chunk.toString('utf8')
      if (str === '\u0003') return finish(false)
      if (/^[sSyY]$/.test(str)) return finish(true)
      if (/^[nN\r\n\u001b]$/.test(str)) return finish(false)
    }
    try {
      process.stdin.setRawMode(true)
    } catch {
      return finish(false)
    }
    process.stdin.resume()
    process.stdin.on('data', onData)
  })
}

export async function pausePrompt(message = 'Pressione Enter para voltar ao menu...') {
  if (!isInteractive) return
  return new Promise(resolve => {
    process.stdout.write(`\n${c.muted(message)}`)
    const finish = () => {
      process.stdin.off('data', onData)
      try {
        process.stdin.setRawMode(false)
      } catch {
        // Ignora
      }
      process.stdin.pause()
      process.stdout.write('\n')
      resolve()
    }
    const onData = chunk => {
      const str = chunk.toString('utf8')
      if (str === '\r' || str === '\n' || str === ' ' || str === '\u001b' || str === '\u0003') finish()
    }
    try {
      process.stdin.setRawMode(true)
    } catch {
      return resolve()
    }
    process.stdin.resume()
    process.stdin.on('data', onData)
  })
}
