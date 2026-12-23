import { existsSync } from 'node:fs'
import { increments } from './bump.mjs'
import { choices, environments, operations, parse, platforms, summary, storageLabels, localBackups } from './catalog.mjs'
import { checkPort, ports } from './doctor.mjs'
import { run } from './run.mjs'
import {
  badge, c, confirmPrompt, createLineReader, pausePrompt, renderBox, selectMenu, supportsInteractive,
} from './ui.mjs'

const operationGroups = {
  doctor: 'Execução local',
  install: 'Execução local',
  suite: 'Execução local',
  start: 'Execução local',
  database: 'Dados e qualidade',
  check: 'Dados e qualidade',
  build: 'Dados e qualidade',
  versions: 'Consulta e manutenção',
  logs: 'Consulta e manutenção',
  backup: 'Consulta e manutenção',
  publish: 'Consulta e manutenção',
  help: 'Consulta e manutenção',
  bump: 'Consulta e manutenção',
}

const operationMeta = {
  doctor: 'node, npm, disco e portas',
  install: 'via lockfile',
  suite: 'todos os apps em dev',
  start: 'um app em dev',
  publish: 'indisponível',
}

const appDescriptions = {
  api: 'Servidor REST / SQLite local',
  Kids: 'App crianças (Expo)',
  Tutors: 'App responsáveis (Expo)',
  Pro: 'Portal profissional (Vite)',
  site: 'Site institucional (Next.js)',
  Institution: 'Painel instituição (Vite)',
  Admin: 'Painel administrativo (Vite)',
  repo: 'Regras, docs e testes do repo',
  all: 'Todos os pacotes',
}

const labels = {
  repo: 'Repositório', all: 'Todos', server: 'Pacote do servidor',
  web: 'Web', apk: 'Android APK', aab: 'Android AAB', ios: 'iOS',
}

async function appItems(keys, action) {
  const interactive = supportsInteractive()
  const showPorts = interactive && action === 'start'
  const statuses = showPorts
    ? await Promise.all(keys.map(async key => {
        const port = ports[key]
        if (!port) return ''
        const free = await checkPort(port)
        return free
          ? `${c.muted(`:${port}`)} ${badge('○ livre', 'green')}`
          : `${c.muted(`:${port}`)} ${badge('● em uso', 'gold')}`
      }))
    : []

  return keys.map((key, index) => ({
    value: key,
    label: labels[key] ?? key,
    plainLabel: labels[key] ?? key,
    description: interactive ? (appDescriptions[key] ?? '') : '',
    meta: statuses[index] ?? '',
  }))
}

async function menu() {
  const reader = supportsInteractive() ? null : createLineReader()
  const interactive = supportsInteractive()

  const mainItems = Object.keys(operations).map(key => ({
    value: key,
    label: operations[key],
    plainLabel: operations[key],
    group: operationGroups[key],
    description: interactive ? (operationMeta[key] ?? '') : '',
    meta: interactive && key === 'publish' ? badge('bloqueado', 'red') : '',
  }))

  try {
    while (true) {
      const action = await selectMenu({
        title: 'FalaAtípica | Operações locais',
        breadcrumb: [],
        items: mainItems,
        groups: true,
        main: true,
        reader,
      })
      if (!action) return
      const args = [action]

      if (Object.hasOwn(storageLabels, action)) {
        try {
          const commandItems = choices(action).map(key => ({
            value: key,
            label: storageLabels[action][key],
            plainLabel: storageLabels[action][key],
          }))
          const command = await selectMenu({
            title: operations[action],
            breadcrumb: [operations[action]],
            items: commandItems,
            reader,
          })
          if (command === null) return
          if (!command) continue
          args.push(command)
          if (['restore', 'verify'].includes(command)) {
            const files = localBackups()
            if (!files.length) {
              console.log(c.gold('Nenhuma cópia local disponível. Use a opção de criar cópia no menu 10.'))
              await pausePrompt()
              continue
            }
            const backupItems = files.map(({ name, date, size }) => {
              const text = date.toLocaleString('pt-BR') + ' · ' + size + ' bytes · ' + name
              return { value: name, label: text, plainLabel: text }
            })
            const name = await selectMenu({
              title: 'Escolha a cópia para restaurar',
              breadcrumb: [operations[action], storageLabels[action][command]],
              items: backupItems,
              reader,
            })
            if (name === null) return
            if (!name) continue
            args.push(name)
          }
          await run(parse(args))
          if (command !== 'status' && await confirmPrompt('Executar?', reader)) {
            await run(parse([...args, '--confirm']))
          }
        } catch (error) {
          console.error(c.red(error.message))
        }
        await pausePrompt()
        continue
      }

      if (choices(action).length) {
        const items = await appItems(choices(action), action)
        const app = await selectMenu({
          title: 'Aplicação',
          breadcrumb: [operations[action]],
          items,
          reader,
        })
        if (app === null) return
        if (!app) continue
        args.push(app)

        if (action === 'bump') {
          const incItems = Object.keys(increments).map(key => ({
            value: key,
            label: increments[key],
            plainLabel: increments[key],
          }))
          const increment = await selectMenu({
            title: 'Alteração',
            breadcrumb: [operations[action], app],
            items: incItems,
            reader,
          })
          if (increment === null) return
          if (!increment) continue
          args.push(increment)
          try {
            await run(parse(args))
            if (await confirmPrompt('Atualizar arquivos locais?', reader)) {
              await run(parse([...args, '--confirm']))
            }
          } catch (error) {
            console.error(c.red(error.message))
          }
          await pausePrompt()
          continue
        }

        if (action === 'build') {
          const envItems = Object.keys(environments).map(key => ({
            value: key,
            label: environments[key],
            plainLabel: environments[key],
          }))
          const env = await selectMenu({
            title: 'Ambiente',
            breadcrumb: [operations[action], app],
            items: envItems,
            reader,
          })
          if (env === null) return
          if (!env) continue
          const platItems = platforms(app).map(key => ({
            value: key,
            label: labels[key] ?? key,
            plainLabel: labels[key] ?? key,
          }))
          const platform = await selectMenu({
            title: 'Plataforma',
            breadcrumb: [operations[action], app, environments[env]],
            items: platItems,
            reader,
          })
          if (platform === null) return
          if (!platform) continue
          args.push(env, platform)
        }
      }

      const job = parse(args)
      if (['install', 'start', 'suite', 'check', 'build'].includes(action)) {
        const rows = []
        if (action === 'start' && ports[job.app]) {
          rows.push(`${c.muted('URL')}      ${c.brand(`http://127.0.0.1:${ports[job.app]}`)}`)
          rows.push(`${c.muted('Modo')}     Desenvolvimento local (Ctrl+C para encerrar)`)
        }
        if (action === 'install') rows.push(c.gold('A instalação substitui as dependências locais.'))
        renderBox(summary(job), rows, action === 'install' ? 'gold' : 'brand')
        if (!await confirmPrompt('Executar?', reader)) continue
      }

      if (interactive && (action === 'suite' || (action === 'start' && job.app === 'api'))
        && !existsSync('Apps/api/.local/fala.sqlite')) {
        renderBox(
          'Banco local não inicializado',
          [
            `${c.muted('Arquivo')}  Apps/api/.local/fala.sqlite`,
            c.gold('A API precisa do banco local antes de iniciar.'),
          ],
          'gold',
        )
        if (!await confirmPrompt('Inicializar o banco local agora?', reader)) continue
        try {
          await run(parse(['database', 'init', '--confirm']))
        } catch (error) {
          console.error(c.red(error.message))
          await pausePrompt()
          continue
        }
      }

      try {
        await run(job)
      } catch (error) {
        console.error(c.red(error.message))
      }
      await pausePrompt()
    }
  } finally {
    reader?.close()
  }
}

try {
  const args = process.argv.slice(2)
  if (args.length) await run(parse(args))
  else await menu()
} catch (error) {
  console.error(c.red(error.message))
  process.exitCode = 1
}
