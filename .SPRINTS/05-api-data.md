# S05 · Banco, API e segurança

**21/12/2026** · [Rodada local S13–S22](13-22-local.md) até a migração 036, com testes descartáveis e limites de validação. O aceite das etapas originais continua separado.

[Quadro](README.md) · [Etapa anterior](04-operations.md) · [Próxima etapa](06-design.md) · [Guia relacionado](../.docs/privacy/data.md)

**Objetivo** — Completar uma rodada de ponta a ponta com persistência, autorização e Swagger verificáveis.

**Depende de** — S04 para rotinas locais e decisão de identidade e banco.

**Skills sugeridas** — `modelar-db`, `postgres-supabase`, `criar-api`, `documentar-api`, `auth-seguranca`, `lgpd`, `testes-unitarios`. Conferir o [roteador](../.agents/SKILLS-ROUTER.json) e abrir apenas as pertinentes à tarefa.

## Por onde começar

Evoluir [Apps/api](../Apps/api/README.md) no lugar. Usar o [inventário de 42 operações](../.docs/api/api.md) e a [matriz de acesso](../.docs/privacy/data.md). Dividir a etapa em entregas pequenas. A primeira cobre apenas uma rodada e sua consulta autorizada.

## Ordem de execução

- [x] **S05.1** · 05A · Decidir provedor e contrato de identidade. Mapear consumidor e escopo de cada rota. Definir fronteira entre demonstração e versão real, com falha segura se faltar configuração.
- [ ] **S05.2** · 05B · Criar banco descartável, migrações e dados fictícios de duas famílias e instituições. Aplicar restrições, índices justificados e transações. Testar concorrência e restauração antes de migrar consumidores.
- [ ] **S05.3** · 05C · Implementar autenticação estabelecida, expiração e revogação. Validar recurso, vínculo e campos no servidor para cada ação. Tratar login abusivo e recuperação. Remover autenticação simulada dos ambientes reais.
- [ ] **S05.4** · 05D · Migrar progresso, agenda, pacientes, notas, relatórios e parcerias por domínio. Separar lista e detalhe no Pro. Impedir gravação duplicada, perda silenciosa e dados de exemplo após falha.
- [ ] **S05.5** · 05E · Validar tipo, formato e tamanho das entradas. Parametrizar consultas. Aplicar CORS restrito, proteção de sessão e CSRF quando pertinente, limites de requisição e autorização de arquivos. Verificar saída de texto e Markdown contra XSS em todos os consumidores, com CSP na web.
- [x] **S05.6** · 05F · Autorizar inscrições e entregas Socket.IO por usuário e vínculo. Emitir após confirmação da gravação. Revogar canais, reduzir payloads e permitir recuperação pela API.
- [x] **S05.7** · 05G · Completar OpenAPI, exemplos fictícios, erros, paginação, escopos e transição de versões. Publicar Swagger protegido conforme ambiente. Testar o documento gerado contra as rotas e respostas reais.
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

### 20/12/2026 · EM VALIDAÇÃO · desenvolvimento Linux

Codex com `subagentes` para separar identidade, clínica, recuperação e revisão de contrato. `modelar-db` orientou restrições e migrações. `auth-seguranca` orientou sessão opaca, revogação e autorização por recurso. `criar-api` orientou registro único de schemas e handlers. `testar` orientou testes negativos e concorrência.

- 5bb80f3, dcaf9d5 e c40d266 · [SQLite local](../.docs/privacy/data.md), migrações 001–003, duas famílias, oito perfis, credenciais sintéticas fornecidas na carga, convites pessoais, agenda, notas privadas, mensagens, resumos e versões. Sem PostgreSQL instalado ou acesso ao Docker pelo usuário da VPS. Node 22.23.5 sinaliza node:sqlite experimental. Aguardar S10 para duas organizações efetivas.
- 96f9cd7 · 26 operações v1, [OpenAPI](../.docs/api/api.md), [eventos](../.docs/api/events.md) e [transição de 42 operações](../.docs/api/migration.md). As rotas simuladas foram arquivadas. O Chromium exibiu 26 blocos e autorização no Swagger em 127.0.0.1:18309. Validador OpenAPI 3.1 e AJV em diretório temporário conferiram 344 exemplos e padrões antes do ajuste de textos de limite e exemplos de erro. O teste local conferiu novamente pares e schemas. As duas mutações negativas em cópia foram detectadas.
- 2ef2bc1 e menu 05/10 · carga atômica, cópia verificada e restauração separada após truncamento. Invalidou sessões e convites pendentes. Testados hash divergente, chaves órfãs, colisão na segunda criança e escrita concorrente. Requer hard links e armazenamento local restrito. Sem criptografia de backup. Não substituir a base ativa. Reversão requer código e cópia compatíveis.
- `npm --prefix Apps/api test` passou 28 testes. Inclui acesso anônimo, vínculo revogado, evento bloqueado, erro 500 injetado antes do commit, repetição concorrente e disputa de nota (200 e 409). O primeiro ensaio HTTP falhou por GET com corpo no próprio teste. Corrigido e repetido. `npm run check` passou 21 testes. A auditoria npm completa da API passou de 16 alertas para zero após atualização e remoção de dependências. Os demais pacotes seguem pendentes.
- Pendências de aceite integral incluem clientes S07–09, organizações S10, parcerias profissionais, funcionalidades sem equivalente na matriz, revisão de papéis, retenção, MFA, recuperação de conta fora do operador, políticas de arquivo e revisão independente. Sem anexos, envio de e-mail, coleta real ou produção. Revisar logs e monitoramento em S12.

### 20/12/2026 · Acompanhamento profissional

O [contrato individual](../.docs/api/api.md) separa a solicitação do profissional da decisão administrativa e da participação de uma instituição. A [migração 013](../Apps/api/migrations/013-pro-licenses.sql) não concede licença retroativa. O serviço em memória confirmou 58 operações, 45 caminhos e 13 migrações. O seed sintético cria duas licenças de demonstração.

Nos primeiros testes a família perdeu o acesso infantil ao sair o único responsável e uma fixture institucional vinculou por engano o profissional usado para testar isolamento. Mantivemos as verificações negativas, adicionamos o cenário sem responsável e usamos um segundo profissional independente na fixture. O teste HTTP e Socket.IO passou em três verificações, incluindo o corte de avisos após vencer uma licença com outro profissional ativo. O teste de migração rejeitou seis vínculos preexistentes e preservou o histórico após reconciliação simulada. A aprovação, renovação, suspensão, expiração, sexta vaga, revogação e reutilização do convite foram exercitadas em SQLite descartável.

Antes de adotar a mudança, revisar perfis legados, processo de autorização e recuperação se o último profissional sair, comprovação de habilitação profissional, cobrança, retenção offline e distribuição das novas versões. Não houve migração de base real ou cobrança.

Validação final em Apps/api com npm --prefix Apps/api test, 65 testes aprovados, nenhuma falha ou teste ignorado. Também foi executado node --test test/http.test.js para a verificação específica dos eventos e o inventário documental foi conferido por node scripts/checks/check-docs.mjs com zero falhas.

### 20/12/2026 · Licenças, continuidade e auditoria

Contrato gerado com 75 operações, 57 caminhos e 17 migrações. As [suítes locais](evidencias/equipe/execucao.txt) passaram em 78 testes de API incluindo confirmação da habilitação, conflito de faturas, sigilo de objetivos, limite da equipe, revogação de sessões, escopo dos boletins e trilha de recusas. O teste de concorrência correlacionou 97 requisições em base sintética. A ampliação posterior do cenário de recuperação aparece na S12. [Revisar as mudanças de acesso](../.docs/api/compatibilidade.md) antes de aprovar migrações.

## 21/12/2026 · Segundo fator da equipe

- Migração 018 e [guia do autenticador](../.docs/privacy/mfa.md). Profissionais e gestores precisam de TOTP em produção. Admin exige novo código e confirmação de identidade na emissão e troca. Auditoria, invalidação de sessões e limpeza dos fatores na restauração verificadas com dados sintéticos.
- Em Apps/api, `NODE_ENV=test node --test test/{admin,runtime,identity}.test.js` passou nos 12 cenários de runtime e identidade. O novo teste administrativo inicialmente passou um arquivo onde o utilitário de backup esperava uma pasta. Corrigido o teste e repetida a suíte administrativa com 13/13. `NODE_ENV=test node --test test/workforce-mfa.test.js` passou em 3/3.
- Builds de Admin, Pro e Institution falharam inicialmente sem URL. Repetidos com `VITE_API_BASE_URL=http://127.0.0.1:18309/api NODE_ENV=production npm --prefix Apps/Admin run build` e configuração equivalente em Pro e Institution, com sucesso. Admin passou no lint e nos 4 testes. Rollup avisou sobre remoção de anotações de dependências.
- `NODE_ENV=test node --test --test-concurrency=1 deploy/hosting.test.mjs deploy/backup/*.test.mjs deploy/audit/*.test.mjs scripts/ops/storage.test.mjs scripts/ops/build.test.mjs` passou em 19/19 com Caddy disponível. `node deploy/production/smoke.mjs` em cópia temporária passou com TLS, WSS, recusa PRO sem segundo fator, reinício e revogação do Admin.
- A entrega privada da chave e a conferência de identidade dependem de operador autorizado. Nenhuma publicação, uso de conta real ou migração de produção. Validar em ambiente aprovado antes de liberar o serviço.

## 21/12/2026 · Gestão, direitos e operação

O [contrato](../.docs/api/api.md) expõe 87 operações em 67 caminhos, com 21 migrações. A [suíte de operações](../Apps/api/test/operations.test.js) inclui renovação, validade, saldo manual, perda e reativação de licença. O primeiro mês parcial fica sem percentual. A restauração mantém os ajustes protegidos até substituição do PIN e exige novo fator para PRO e gestores. Passaram 91 testes da API com SQLite sintético, incluindo autorização, contrato, falhas de auditoria, repetição e recuperação. A consulta administrativa separa acessos e suporte em filtros de auditoria. Os [resultados](evidencias/local/execucao.txt) não certificam conformidade ou dimensionamento da VPS.

### 21/12/2026 · Licenciamento por vigência

[Condições comerciais PRO](../.docs/admin/pro-plans.md) com migração 023, validação de limite no cadastro e aceite, teste e desconto controlados pelo Admin. Em SQLite temporário, `NODE_ENV=test node --test --test-name-pattern='plano individual|licença individual|contrato' Apps/api/test/{admin,contract}.test.js` passou nos cenários de licença e plano, incluindo transferência recusada sem perda de vínculo. Admin passou em 5 testes, lint, TypeScript e build web com avisos do Rollup sobre anotações no Zod. A verificação de cupom em navegador fica na rodada integrada de S12. Sem migração de dados reais.

## 21/12/2026 · Colaboração e limites

Após as migrações 022 a 025, o contrato gerado tem 98 operações em 73 caminhos. A [suíte de conversas](../Apps/api/test/team-chat.test.js) exercitou autorização, repetição concorrente, perda de vínculo e licença, novo consentimento sem histórico e auditoria sem conteúdo. A suíte completa passou 95 testes em SQLite local. Após a inclusão do fechamento dos canais na recuperação, [manutenção](../Apps/api/test/maintenance.test.js) e Docker passaram em 13 testes combinados. A [jornada](../scripts/browser/journey.cjs) validou no Chromium a autorização de uma dupla, envio, leitura e revogação. A política de representação e guarda permanece pendente.

## 21/12/2026 · Swagger descartável

O [Sandbox](../.docs/api/api.md#swagger-descartável) carrega em memória os perfis sintéticos por uma hora em loopback. O servidor comum e a implantação continuam separados. A [suíte de isolamento](../Apps/api/test/sandbox.test.js) com contrato e HTTP passou em 7/7. A primeira tentativa do painel tentou limpar a autorização antes de ela existir. A guarda de inicialização e a abertura das listas de operações corrigiram o fluxo. O [teste Chromium](../scripts/browser/sandbox.cjs) passou no cadastro, troca de perfil, recusas 403 e 401, redefinição e login de Admin. Integra o verificador de candidata. O ensaio não esperou uma hora inteira pelo encerramento automático. Os processos de teste foram encerrados.

## 21/12/2026 · Custódia da recuperação

Na [custódia opcional](../.docs/privacy/custodia.md), o ensaio sintético verificou adesão, recusa de assinaturas repetidas, expiração, substituição de pedido, alterações de senha e vínculo Google, consumo e auditoria. NODE_ENV=test com custody, admin e maintenance passou em 22/22. A restauração com WAL foi repetida após adicionar asserções de invalidação do pedido e preservação das chaves públicas. Não houve adesão real. Não foram ensaiados transporte humano ou equipamentos de custódia independentes.

## Acessos de aplicativo · 21/12/2026

[Dispositivos e versões](../.docs/admin/dispositivos.md). Reconhecimento temporário limitado à sessão, remoção de confiança e revogação seletiva pela administração. Passaram o cenário dedicado em admin.test.js e os sete testes combinados de manutenção e recuperação após a migração 032. TypeScript de Kids e Tutors e validação do Admin com cinco testes, lint e build aprovados. A marca não identifica fisicamente o equipamento.
