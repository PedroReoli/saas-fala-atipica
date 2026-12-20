const assert = require('node:assert/strict')
const test = require('node:test')
const { z } = require('zod')
const { createService } = require('../server')
const { openDatabase } = require('../src/core/db')

function setup(t) {
  const db = openDatabase(':memory:')
  const { app, contract, io } = createService(db)
  t.after(async () => {
    await io.close()
    db.close()
  })
  // Verificar o documento serializado, sem recorrer aos schemas originais dos handlers.
  return { app, document: JSON.parse(JSON.stringify(contract)) }
}

function expressOperations(app) {
  const pairs = []
  for (const layer of app.router.stack) {
    if (!layer.route) {
      assert.ok(!layer.handle.stack, 'Atualize o inventário para percorrer o roteador aninhado.')
      continue
    }
    const { path, methods } = layer.route
    for (const method of Object.keys(methods)) {
      if (method === 'get' && ['/api/health', '/api/docs.json'].includes(path)) continue
      const normalized = path.split('/').map(part => part.startsWith(':') ? '{' + part.slice(1) + '}' : part)
      pairs.push(method.toUpperCase() + ' ' + normalized.join('/'))
    }
  }
  return pairs.sort()
}

function operations(document) {
  return Object.entries(document.paths).flatMap(([path, item]) =>
    Object.entries(item)
      .filter(([method]) => /^(get|post|put|patch|delete|options|head|trace)$/.test(method))
      .map(([method, operation]) => ({ path, method: method.toUpperCase(), operation })))
}

test('Express e OpenAPI registram os mesmos pares de método e caminho, sem duplicatas', t => {
  const { app, document } = setup(t)
  const active = expressOperations(app)
  const declared = operations(document)
  assert.ok(active.length)
  assert.equal(new Set(active).size, active.length)
  assert.deepEqual(declared.map(({ path, method }) => method + ' ' + path).sort(), active)
  const ids = declared.map(({ operation }) => operation.operationId)
  assert.ok(ids.every(Boolean))
  assert.equal(new Set(ids).size, ids.length)
})

test('parâmetros, segurança e exemplos respeitam os esquemas publicados em JSON', t => {
  const { document } = setup(t)
  const cache = new Map()
  function validate(schema, value, label) {
    if (schema.$ref) {
      assert.match(schema.$ref, /^#\/components\/schemas\/[\w.-]+$/)
      schema = document.components.schemas[schema.$ref.split('/').at(-1)]
      assert.ok(schema, 'Referência não resolvida em ' + label)
    }
    if (!cache.has(schema)) cache.set(schema, z.fromJSONSchema(schema))
    assert.ok(cache.get(schema).safeParse(value).success, 'Exemplo incompatível em ' + label)
  }

  assert.equal(document.components.securitySchemes.bearer.scheme, 'bearer')
  for (const { path, method, operation } of operations(document)) {
    const name = method + ' ' + path
    const keys = [...path.matchAll(/\{([^}]+)\}/g)].map(match => match[1]).sort()
    const pathParams = operation.parameters.filter(param => param.in === 'path')
    assert.deepEqual(pathParams.map(param => param.name).sort(), keys, name)
    assert.deepEqual(operation.security, ['POST /api/v1/login','POST /api/v1/admin/login','POST /api/v1/admin/google'].includes(name) ? [] : [{ bearer: [] }], name)
    for (const param of operation.parameters) {
      if (param.in === 'path') assert.equal(param.required, true, name)
      if (param.in === 'path' || param.example !== undefined || param.schema.default !== undefined) {
        validate(param.schema, param.example ?? param.schema.default, name + ' ' + param.name)
      }
    }
    if (operation.requestBody) {
      const media = operation.requestBody.content['application/json']
      validate(media.schema, media.example, name + ' entrada')
    }
    assert.ok(operation.responses[200].headers['X-Request-Id'], name)
    for (const [status, response] of Object.entries(operation.responses)) {
      const media = response.content['application/json']
      validate(media.schema, media.example, name + ' ' + status)
    }
  }
})
