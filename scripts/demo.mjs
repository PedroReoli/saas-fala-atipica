import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { start } from './ops/start.mjs'

async function main() {
  if (!process.stdin.isTTY || !process.stdout.isTTY)
    throw Error('Abra um terminal privado para iniciar a demonstração.')
  const rl = createInterface({
    input: process.stdin,
    output: new Writable({
      write(chunk, encoding, done) {
        done()
      },
    }),
    terminal: true,
  })
  let password
  try {
    process.stdout.write('Crie uma senha só para esta demonstração (12 a 256 caracteres, entrada oculta) ')
    password = await rl.question('')
  } finally {
    rl.close()
    console.log()
  }
  if (!password.trim() || password.length < 12 || password.length > 256)
    throw Error('Senha temporária inválida.')
  process.env.PORT = '3012'
  console.log('DEMONSTRAÇÃO LOCAL · Use um perfil de navegador descartável. Não insira dados reais.')
  console.log('Contas @example.invalid · pro-1, tutor-1, kid-1, manager-1 e admin. Ctrl+C encerra tudo.')
  await start('all', password)
}
main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
