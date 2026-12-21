# FalaAtípica · API de desenvolvimento

Para testar sem gravar em disco, use o [Swagger Sandbox](../../.docs/api.md#swagger-descartável). A API comum continua usando o arquivo local.

Para o modo persistente com MFA, migrações explícitas e banco externo ao pacote, consulte o [guia de preparação](../../.docs/producao.md).

Na raiz execute `npm run ops -- install api`, confira `npm run ops -- database init` e aplique a inicialização local com `npm run ops -- database init --confirm`. Prossiga pelo [guia de dados sintéticos](../../.docs/operations.md) e execute `npm run ops -- start api`. Use apenas em loopback.

[Servidor](server.js) · [Administração](ADMIN.md) · [Contrato v1](../../.docs/api.md) · [Dados](../../.docs/data.md) · [Operações anteriores](../../.docs/migration.md)

Confira [health](http://127.0.0.1:3001/api/health) e [Swagger](http://127.0.0.1:3001/api/docs/) na porta padrão. Rode `npm --prefix Apps/api test` para testar em bases descartáveis sem depender da demonstração. A suíte inclui falha intencional de gravação com HTTP 500 e verifica o rollback.
