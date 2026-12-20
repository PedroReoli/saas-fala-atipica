const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const express = require('express');
const logger = require('../src/utils/logger');
const middleware = require('../src/middleware/loggerMiddleware');

test('log registra apenas o padrão da rota e um cliente permitido', async t => {
  assert.equal(logger.logsDir, path.resolve(__dirname, '../../logs'));
  const record = t.mock.method(logger, 'logRequest', () => true);
  const app = express();
  app.use(middleware);
  app.get('/perfil/:id', (req, res) => res.json({ ok: true }));
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await require('node:events').once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  for (const [route, status] of [['/perfil/sintetico?appType=kids', 200],
    ['/fora/sintetico?appType=sintetico&appType=pro', 404]]) {
    const response = await fetch(origin + route);
    assert.equal(response.status, status);
    await response.text();
  }
  const entries = record.mock.calls.map(call => call.arguments[0]);
  assert.deepEqual(entries.map(({ app, endpoint }) => [app, endpoint]),
    [['kids', '/perfil/:id'], ['unknown', 'unknown']]);
  assert.doesNotMatch(JSON.stringify(entries), /sintetico/);
});
