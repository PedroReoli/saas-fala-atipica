const { spawn } = require('node:child_process')
const { once } = require('node:events')
const { createInterface } = require('node:readline')

async function withSandbox(environment, check, timeoutMs = 90000) {
  const child = spawn(process.execPath, [require.resolve('./start')], {
    env: { ...process.env, ...environment, NODE_ENV: 'test', SANDBOX_PORT: '0' },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  const exited = once(child, 'exit')
  const timeout = setTimeout(() => child.kill('SIGKILL'), timeoutMs)
  try {
    for await (const line of createInterface({ input: child.stdout })) {
      const base = line.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0]
      if (base) {
        child.stdout.resume()
        return await check(base)
      }
    }
    throw Error('O Sandbox não iniciou.')
  } finally {
    child.kill()
    await exited
    clearTimeout(timeout)
  }
}
module.exports = { withSandbox }
