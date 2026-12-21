import assert from 'node:assert/strict'
import test from 'node:test'

for (const app of ['Kids', 'Tutors']) {
  test(`${app} usa a mesma origem no HTTP e no socket`, async t => {
    const key = 'EXPO_PUBLIC_API_BASE_URL'
    const previous = process.env[key]
    t.after(() => {
      delete globalThis.__DEV__
      if (previous === undefined) delete process.env[key]
      else process.env[key] = previous
    })
    let run = 0
    function read(value, dev = false) {
      globalThis.__DEV__ = dev
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
      return import(`../../Apps/${app}/src/config/api.ts?case=${run++}`)
    }
    for (const invalid of [undefined, '', '  ', 'http://host/', 'http://host/api?q=1', 'https://user@host/api']) {
      await assert.rejects(read(invalid), /EXPO_PUBLIC_API_BASE_URL/)
    }
    assert.equal((await read(undefined, true)).API_BASE_URL, 'http://127.0.0.1:3001/api')
    for (const origin of ['http://127.0.0.1:18379', 'https://api.example.org', 'http://[::1]:3001']) {
      const config = await read(' ' + origin + '/api/ ')
      assert.equal(config.API_BASE_URL, origin + '/api')
      assert.equal(config.SOCKET_URL, origin)
    }
  })
}
