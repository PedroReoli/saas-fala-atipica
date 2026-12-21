const { z } = require('zod')
function schema(type, io = 'input') {
  const { $schema, ...value } = z.toJSONSchema(type, { io, unrepresentable: 'throw' })
  return value
}
const json = (schema, example) => ({ 'application/json': { schema, example } })
const codes = {
  400: 'INVALID_INPUT',
  401: 'NO_SESSION',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  413: 'TOO_LARGE',
  415: 'JSON_REQUIRED',
  429: 'LIMIT',
  500: 'INTERNAL',
  503: 'BUSY',
}
const errors = {
  400: 'Entrada inválida',
  401: 'Sessão inválida ou expirada',
  403: 'Acesso negado',
  404: 'Recurso indisponível',
  409: 'Conflito de versão ou duplicidade',
  413: 'Corpo acima de 32 KiB',
  415: 'Envie JSON',
  429: 'Aguarde antes de repetir',
  500: 'Falha interna',
  503: 'Serviço indisponível',
}

function document(routes) {
  const paths = {}
  for (const r of routes) {
    const path = '/api/v1' + r.path.replace(/:(\w+)/g, '{$1}')
    const parameters = Object.entries(r.params.shape).map(([name, type]) => ({
      in: 'path',
      name,
      required: true,
      schema: schema(type),
      example: name === 'childId' ? 'child-1' : 'demo-1',
    }))
    if (r.query) {
      const query = schema(r.query)
      for (const [name, type] of Object.entries(query.properties)) {
        parameters.push({
          in: 'query',
          name,
          required: query.required?.includes(name) ?? false,
          schema: type,
        })
      }
    }
    const responses = {
      200: {
        description: 'Operação confirmada',
        headers: { 'X-Request-Id': { schema: { type: 'string' } } },
        content: json(
          {
            type: 'object',
            required: ['data'],
            additionalProperties: false,
            properties: { data: schema(r.output, 'output') },
          },
          { data: r.sample },
        ),
      },
    }
    for (const [status, description] of Object.entries(errors)) {
      responses[status] = {
        description,
        content: json(
          { $ref: '#/components/schemas/Failure' },
          {
            error: {
              code: status === '401' && r.path === '/login' ? 'INVALID_LOGIN' : codes[status],
              message: description,
            },
            requestId: 'demo-1',
          },
        ),
      }
    }
    const operation = {
      operationId: r.id,
      summary: r.summary,
      tags: [r.tag],
      description:
        r.description +
        ' Acesso: ' +
        (r.roles.join(', ') || 'público') +
        (r.path.includes(':childId') ? ' com vínculo ativo à criança.' : '.') +
        ' Até 180 requisições por minuto por IP. Corpo até 32 KiB.' +
        (r.path === '/login' ? ' Login limitado a 30 requisições por minuto por IP.' : ''),
      parameters,
      security: r.roles.length ? [{ bearer: [] }] : [],
      responses,
    }
    if (r.body) operation.requestBody = { required: true, content: json(schema(r.body), r.example) }
    paths[path] ??= {}
    paths[path][r.method] = operation
  }
  return {
    openapi: '3.1.0',
    info: {
      title: 'FalaAtípica · API local',
      version: '1.0.0',
      description:
        'Desenvolvimento local. As gravações usam o banco desta API. Para simulação descartável, inicie o Sandbox separado com npm --prefix Apps/api run sandbox e abra o endereço informado no terminal. Uso do token pelo cabeçalho Authorization: Bearer.',
    },
    paths,
    components: {
      securitySchemes: { bearer: { type: 'http', scheme: 'bearer' } },
      schemas: {
        Failure: {
          type: 'object',
          required: ['error', 'requestId'],
          properties: {
            requestId: { type: 'string' },
            error: {
              type: 'object',
              required: ['code', 'message'],
              properties: { code: { type: 'string' }, message: { type: 'string' } },
            },
          },
        },
      },
    },
  }
}
module.exports = { document }
