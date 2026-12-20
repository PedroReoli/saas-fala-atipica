# S05 · Banco, API e segurança

[Quadro](README.md) · [Etapa anterior](04-operations.md) · [Próxima etapa](06-design.md) · [Guia relacionado](../.docs/data.md)

**Objetivo** — Completar uma rodada de ponta a ponta com persistência, autorização e Swagger verificáveis.

**Depende de** — S04 para rotinas locais e decisão de identidade e banco.

**Skills sugeridas** — `modelar-db`, `postgres-supabase`, `criar-api`, `documentar-api`, `auth-seguranca`, `lgpd`, `testes-unitarios`. Conferir o [roteador](../.agents/SKILLS-ROUTER.json) e abrir apenas as pertinentes à tarefa.

## Por onde começar

Evoluir [Apps/api](../Apps/api/README.md) no lugar. Usar o [inventário de 42 operações](../.docs/api.md) e a [matriz de acesso](../.docs/data.md). Dividir a etapa em entregas pequenas. A primeira cobre apenas uma rodada e sua consulta autorizada.

## Ordem de execução

- [ ] **S05.1** · 05A · Decidir provedor e contrato de identidade. Mapear consumidor e escopo de cada rota. Definir fronteira entre demonstração e versão real, com falha segura se faltar configuração.
- [ ] **S05.2** · 05B · Criar banco descartável, migrações e dados fictícios de duas famílias e instituições. Aplicar restrições, índices justificados e transações. Testar concorrência e restauração antes de migrar consumidores.
- [ ] **S05.3** · 05C · Implementar autenticação estabelecida, expiração e revogação. Validar recurso, vínculo e campos no servidor para cada ação. Tratar login abusivo e recuperação. Remover autenticação simulada dos ambientes reais.
- [ ] **S05.4** · 05D · Migrar progresso, agenda, pacientes, notas, relatórios e parcerias por domínio. Separar lista e detalhe no Pro. Impedir gravação duplicada, perda silenciosa e dados de exemplo após falha.
- [ ] **S05.5** · 05E · Validar tipo, formato e tamanho das entradas. Parametrizar consultas. Aplicar CORS restrito, proteção de sessão e CSRF quando pertinente, limites de requisição e autorização de arquivos. Verificar saída de texto e Markdown contra XSS em todos os consumidores, com CSP na web.
- [ ] **S05.6** · 05F · Autorizar inscrições e entregas Socket.IO por usuário e vínculo. Emitir após confirmação da gravação. Revogar canais, reduzir payloads e permitir recuperação pela API.
- [ ] **S05.7** · 05G · Completar OpenAPI, exemplos fictícios, erros, paginação, escopos e transição de versões. Publicar Swagger protegido conforme ambiente. Testar o documento gerado contra as rotas e respostas reais.
- [ ] **S05.8** · 05H · Revisar privacidade, retenção, auditoria, backups e alertas. Ensaiar falha do banco com recuperação do último estado consistente. Registrar evidências separadas por domínio.

## Aceite verificável

| Cenário | Resultado a demonstrar |
| --- | --- |
| Identidade e isolamento | Sem sessão, vínculo revogado, outra criança e outra instituição não recebem dados por HTTP, socket, arquivo ou exportação |
| Rodada repetida e gravações concorrentes | Uma tentativa por chave, sem perda de tentativas distintas. Falha antes da confirmação não gera evento de sucesso |
| Texto externo e logs | Entrada de teste inerte aparece como texto seguro em web e relatórios. Logs não contêm credenciais nem notas clínicas |
| Contrato | Cada operação ativa tem exemplo, schema, autorização e erros conferidos. Diferenças de contrato falham na validação |
| Recuperação | Base descartável restaurada, contagens conciliadas e consultas dos perfis repetidas |

## Se houver falha

Bloquear o fluxo afetado. Reverter o consumidor somente se o contrato anterior ainda for compatível e seguro. Em incidente de integridade, suspender escritas, preservar evidências e seguir a restauração ensaiada. Nunca reativar login fictício em produção.

**Revisão sugerida** — Backend, revisão independente de segurança e responsável por privacidade antes de dados reais.

## Registro da execução

Usar o [modelo de evidência](README.md#registro-de-evidência). Sem evidência de execução desta etapa.
