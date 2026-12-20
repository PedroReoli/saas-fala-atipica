import { increments } from './bump.mjs'
import { createInterface } from 'node:readline'
import { choices, environments, operations, parse, platforms, summary, storageLabels, localBackups } from './catalog.mjs'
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
      if (/^\d+$/.test(value) && options[Number(value) - 1]) return options[Number(value) - 1]
      console.log('Escolha um número da lista.')
    }
  }
  try {
    while (true) {
      const action = await choose('FalaAtípica | Operações locais', Object.keys(operations), operations, true)
      if (!action) return
      const args = [action]
      if (Object.hasOwn(storageLabels, action)) {
        try {
          const command = await choose(operations[action], choices(action), storageLabels[action])
          if (command === null) return
          if (!command) continue
          args.push(command)
          if (['restore','verify'].includes(command)) {
            const files = localBackups()
            if (!files.length) {
              console.log('Nenhuma cópia local disponível. Use a opção de criar cópia no menu 10.')
              continue
            }
            const labels = Object.fromEntries(files.map(({ name, date, size }) =>
              [name, date.toLocaleString('pt-BR') + ' · ' + size + ' bytes · ' + name]))
            const name = await choose('Escolha a cópia para restaurar', files.map(file => file.name), labels)
            if (name === null) return
            if (!name) continue
            args.push(name)
          }
          await run(parse(args))
          if (command !== 'status' && /^s(im)?$/i.test(await ask('Executar? [s/N] '))) {
            await run(parse([...args, '--confirm']))
          }
        } catch (error) {
          console.error(error.message)
        }
        continue
      }
      if (choices(action).length) {
        const app = await choose('Aplicação', choices(action), labels)
        if (app === null) return
        if (!app) continue
        args.push(app)
        if (action === 'bump') {
          const increment = await choose('Alteração', Object.keys(increments), increments)
          if (increment === null) return
          if (!increment) continue
          args.push(increment)
          try {
            await run(parse(args))
            if (/^s(im)?$/i.test(await ask('Atualizar arquivos locais? [s/N] '))) await run(parse([...args, '--confirm']))
          } catch (error) { console.error(error.message) }
          continue
        }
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
