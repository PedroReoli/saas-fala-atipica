import { createInterface } from 'node:readline'
import { choices, environments, operations, parse, platforms, summary } from './catalog.mjs'
import { run } from './run.mjs'

async function menu() {
  const input = createInterface({ input: process.stdin, terminal: false })
  const lines = input[Symbol.asyncIterator]()
  const labels = { repo: 'Repositório', all: 'Todos', server: 'Pacote do servidor',
    web: 'Web', apk: 'Android APK', aab: 'Android AAB', ios: 'iOS' }
  async function ask(message) {
    process.stdout.write(message)
    return (await lines.next()).value?.trim()
  }
  async function choose(title, options, names, main = false) {
    console.log('\n' + title)
    options.forEach((key, i) => console.log(String(i + 1).padStart(2, '0'), names[key] ?? key))
    console.log(main ? '00 Sair' : '00 Voltar ao início · S Sair')
    while (true) {
      const value = await ask('Escolha o número > ')
      if (value === undefined || /^s$/i.test(value)) return null
      if (/^0{1,2}$/.test(value)) return ''
      if (/^\d{1,2}$/.test(value) && options[Number(value) - 1]) return options[Number(value) - 1]
      console.log('Escolha um número da lista.')
    }
  }
  try {
    while (true) {
      const action = await choose('FalaAtípica | Operações locais', Object.keys(operations), operations, true)
      if (!action) return
      const args = [action]
      if (choices(action).length) {
        const app = await choose('Aplicação', choices(action), labels)
        if (app === null) return
        if (!app) continue
        args.push(app)
        if (action === 'build') {
          const env = await choose('Ambiente', Object.keys(environments), environments)
          if (env === null) return
          if (!env) continue
          const platform = await choose('Plataforma', platforms(app), labels)
          if (platform === null) return
          if (!platform) continue
          args.push(env, platform)
        }
      }
      const job = parse(args)
      if (['install', 'start', 'suite', 'check', 'build'].includes(action)) {
        console.log(summary(job))
        if (action === 'install') console.log('A instalação substitui as dependências locais.')
        if (!/^s(im)?$/i.test(await ask('Executar? [s/N] '))) continue
      }
      try {
        await run(job)
      } catch (error) {
        console.error(error.message)
      }
    }
  } finally {
    input.close()
  }
}

try {
  const args = process.argv.slice(2)
  if (args.length) await run(parse(args))
  else await menu()
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
