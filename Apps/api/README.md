# FalaAtípica · API de desenvolvimento

[Aplicativos](../README.md) · [Documentação](../../.docs/README.md) · [Scripts](../../scripts/README.md)

Para testar sem gravar em disco, use o [Swagger Sandbox](../../.docs/api/api.md#swagger-descartável). A API comum continua usando o arquivo local.

Para o modo persistente com MFA, migrações explícitas e banco externo ao pacote, consulte o [guia de preparação](../../.docs/release/producao.md).

Na raiz execute `npm run ops -- install api`, confira `npm run ops -- database init` e aplique a inicialização local com `npm run ops -- database init --confirm`. Prossiga pelo [guia de dados sintéticos](../../.docs/operations/operations.md) e execute `npm run ops -- start api`. Use apenas em loopback.

[Servidor](server.js) · [Administração](ADMIN.md) · [Contrato v1](../../.docs/api/api.md) · [Dados](../../.docs/privacy/data.md) · [Operações anteriores](../../.docs/api/migration.md)

Confira [health](http://127.0.0.1:3001/api/health) e [Swagger](http://127.0.0.1:3001/api/docs/) na porta padrão. Rode `npm --prefix Apps/api test` para testar em bases descartáveis sem depender da demonstração. A suíte inclui falha intencional de gravação com HTTP 500 e verifica o rollback.

## Domínios da API

O [servidor](server.js) registra as rotas e compõe as dependências. O [núcleo](src/core) reúne banco, identidade, HTTP, eventos e [política operacional](src/core/operating-policy.js). A manutenção vale para HTTP e Socket.IO.

| Módulo | Responsabilidade | Entrada |
| --- | --- | --- |
| [identity](src/identity) | Login, dispositivos, continuidade de vínculo e PIN | [Acesso](src/identity/access.js) |
| [care](src/care) | Atividades, metas, consultas, família e conversa da equipe | [Plano](src/care/care-plan.js) e [Oficina](src/care/studio.js) |
| [institution](src/institution) | Organizações, unidades, grupos e reservas | [Instituição](src/institution/institution.js) |
| [commerce](src/commerce) | Licenças, planos, contratos e patrocínios | [Licenciamento](src/commerce/pro-licenses.js) |
| [privacy](src/privacy) | Solicitações, permissões e auditoria de dados | [Privacidade](src/privacy/privacy.js) |
| [admin](src/admin) | Administração, suporte e políticas de operação | [Governança](src/admin/governance.js) |

Os [testes](test) usam dados sintéticos. O [sandbox](sandbox) fica fora da distribuição persistente.
