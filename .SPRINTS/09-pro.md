# S09 · Pro

[Quadro](README.md) · [Etapa anterior](08-tutors.md) · [Próxima etapa](10-institution.md) · [Guia relacionado](../.docs/product/product.md)

**Objetivo** — Registrar um atendimento e compartilhar o resumo correto sem perder o histórico.

**Depende de** — S05, S06 e jornada familiar da S08.

**Skills sugeridas** — `code-architecture-auditor`, `frontend-design`, `auth-seguranca`, `testes-unitarios`. Conferir o [roteador](../.agents/SKILLS-ROUTER.json) e abrir apenas as pertinentes à tarefa.

## Por onde começar

Começar pelo defeito em [anotações](../.old-archives/mvp/pro-4fc0043/pages/SessionNotesPage.tsx) e pelo conflito de [relatórios](../.old-archives/mvp/pro-4fc0043/pages/ReportsPage.tsx). Mapear no [roteador](../.old-archives/mvp/pro-4fc0043/Routes/index.tsx) as telas incompletas antes de redesenhar a navegação.

## Ordem de execução

- [x] **S09.1** · Organizar a entrada por agenda do dia, busca de pacientes e próxima sessão. Criar cadastro mínimo e confirmação explícita de vínculo, sem transferência implícita em convites.
- [x] **S09.2** · Separar detalhes de paciente, histórico e ações clínicas. Exibir contexto do paciente antes de qualquer gravação ou compartilhamento.
- [x] **S09.3** · Persistir sessões e notas na API. Manter edição em falha, sinalizar conflitos, salvar versão e exibir confirmação apenas após resposta persistida.
- [ ] **S09.4** · Substituir relatórios de exemplo por listagem e detalhe reais. Gerar resumo autorizado, pré-visualizar destinatário e auditar compartilhamento e exportação.
- [ ] **S09.5** · Testar agendamento concorrente, parcerias, revogações e permissões por função. Funções clínicas sem aceite ficam indisponíveis com comunicação clara.

## Aceite verificável

| Cenário | Resultado a demonstrar |
| --- | --- |
| Salvar e reabrir | A mesma nota e versão retornam após nova sessão autenticada. Um erro de banco não dispara sucesso |
| Dois profissionais editando | Conflito é informado sem substituir silenciosamente a versão mais recente |
| Relatório vazio e compartilhado | Sem histórico aparece estado vazio. Após liberação, apenas o destinatário lê o resumo e nunca a nota privada |

## Se houver falha

Bloquear novas edições do registro em conflito, preservar alterações para reconciliação autorizada e manter leitura segura do último estado confirmado.

**Revisão sugerida** — Profissional responsável pelo fluxo, desenvolvimento e privacidade.

## Registro da execução

### Execução técnica em validação

A tela anterior de notas apenas disparava um alerta. A listagem de relatórios voltava a exemplos até quando a lista real estava vazia. O roteador expunha rotas inacabadas de avaliações, medicamentos e gestão. A substituição inicia por agenda e busca, oferece cadastro confirmado e separa ações dentro do [paciente](../Apps/Pro/src/clinical/Patient.tsx). Serviços antigos ficaram no arquivo histórico. Aplicadas pela equipe as skills subagentes, frontend-design, frontend, testes-unitarios e testar.

- Pro passou em 15 testes, incluindo duas sessões do autor, pro alheio, tutor, correção com motivo, conflito de versão e resposta perdida após gravação. Ensaio da agenda no fuso de São Paulo confirmou conversão para UTC, recusa de sobreposição, reprogramação que remove confirmação, início, término e cancelamento. O editor de relatório preservou o texto em conflito no teste isolado.
- Build web dev com a configuração da S07. [Roteiro Chromium](../scripts/browser/pro.cjs) por `node scripts/browser/pro.cjs <pasta-payload>` com duas identidades. Cadastro, busca sem acento, agenda e início. Um trigger temporário rejeitou a gravação com HTTP 500. O editor manteve o rascunho e zero linhas persistiram. Depois de remover o trigger e reconciliar, a versão 1 reapareceu após novo login. O primeiro teste esperou um item de histórico fechado. Corrigido para expandir o histórico antes da comparação. Finalização e relatório privado, seguido da liberação para o responsável, passaram sem nota no retorno. Painel sem rolagem horizontal a 320, 768 e 1366 px.
- A trilha registra operação, ator, recurso e data. Exportação, parcerias entre profissionais e transferências continuam indisponíveis. Requer revisão de acesso, retenção, validade documental e uso com profissionais. Rascunhos existem na sessão em memória. O npm audit após atualização compatível ainda apontou 9 alertas moderados. Próximo passo é isolar o contexto institucional.

### 20/12/2026 · Licença individual e entrada por convite

O primeiro contato usa o e-mail de Pedro no login Pro. A administração cria uma conta de perfil Profissional em Contas e fornece a senha inicial por canal privado. No primeiro acesso, o Pro solicita a licença. O Admin revisa em Profissionais, confere nome e e-mail e define a validade em UTC ou suspende o acesso. A tela do Pro permite consultar a decisão e solicitar renovação após o vencimento. A negociação continua manual. O painel de mensalidades considera somente contratos institucionais.

O Pro com licença ativa cadastra o paciente e convida o responsável. No Tutors, a família aceita o código, vincula a conta Kids e pode convidar outros profissionais até o limite de cinco no total. O aplicativo avisa sobre a perda de acesso ao encerrar o último vínculo profissional ativo. A matrícula institucional exige convite próprio e aceite do responsável para uma criança disponível.

- Dados sintéticos em SQLite em memória. Testes executados pelo script test em Pro (18), Admin (3), Tutors (22) e Institution (5). Os testes antigos de notas e relatórios falharam com ausência de licença nas contas de teste. A correção incluiu licenças nas fixtures e criação da criança pelo Pro, com aceite pelo tutor. O teste do Tutors também confirma a recusa do cadastro direto e a perda de acesso após a saída do último profissional.
- Chromium local com API em 127.0.0.1. No Admin a primeira automação tentou entrar antes da confirmação da nova conta. O teste agora aguarda a linha criada e verifica solicitação, aprovação e suspensão. O teste do Tutors passou a considerar a atualização automática ao revogar o vínculo durante a sessão. Ambos passaram após os ajustes.
- Lint e build de Pro, Admin e Institution, verificação de tipos e exportação web Expo de Tutors concluídos. Na primeira automação do Pro o cadastro sintético era repetido ao reentrar. A fixture agora é criada uma vez. As suítes de navegador de Pro e Institution passaram, assim como a jornada integrada Kids, Tutors e Pro com uma rodada por Socket.IO, mensagem, histórico, expiração e axe. As verificações cobriram builds web em Chromium. A decisão administrativa passa a valer na API. Após uma aprovação, o profissional consulta a situação pelo botão ou entra novamente. Sem cobrança automática, envio de e-mail ou teste em aparelho físico.

### 20/12/2026 · Conferência de habilitação e faturas individuais

Na [aprovação](../Apps/api/ADMIN.md), o Admin confirma a conferência de registro ou formação e define valor mensal e vigência. A migração 014 suspende concessões antigas para revalidação, sem gerar comprovação fictícia. Cada fatura permanece ligada à versão do contrato na emissão. O profissional consulta faturas em sua conta. O Admin registra recebimento integral ou cancelamento e vê saldos vencidos por profissional. O pagamento ocorre fora da plataforma.

- Node em Apps/api com test/admin.test.js e test/contract.test.js confirmou 14 testes. Inclui migração comercial, acesso cruzado, valor inválido, competência duplicada, concorrência por versão, atraso UTC, renovação sem alterar faturas antigas e baixa auditada uma única vez.
- Passaram lint, tipos e build do PRO e do Admin com VITE_API_BASE_URL de loopback em 18309. O primeiro build do Admin sem variável foi recusado como previsto. O teste de validação de resposta usou tamanho de página errado na primeira execução e foi corrigido para os 20 registros do contrato. Suítes locais com 20 testes no PRO e 4 no Admin.
- O [roteiro do Admin](../scripts/browser/admin.cjs) passou em Chromium com dados sintéticos. Exercitou análise do pedido, conferência, emissão, baixa, consulta do titular pela API, suspensão e axe. A checagem de habilitação continua humana e a receita individual não é somada ao indicador institucional. Sem gateway, validação de conselho externo ou migração de bases reais.

### 21/12/2026 · Acompanhamento profissional local

[Contrato e limites](../.docs/product/acompanhamento.md). Filtro de pacientes sem próxima sessão, repetição com confirmação individual, roteiro de anamnese, onze propostas de atividade, comparação por período, seleção personalizada de tópicos e preparação segura de impressão.

- Em Apps/Pro, passaram npm --prefix Apps/Pro test com 26 casos, npm --prefix Apps/Pro run lint e npm --prefix Apps/Pro run build com VITE_API_BASE_URL em loopback na porta 18309. No início, o build rejeitou a variável ausente. O TypeScript também identificou uma função de impressão ainda sem botão, corrigida antes do build final. Rollup avisou sobre comentários de otimização de uma dependência.
- O [roteiro principal](../scripts/browser/pro.cjs) passou em Chromium e confirmou quatro imagens. O primeiro teste complementar não reconheceu o asterisco de campo obrigatório e recebeu ajuste de seletor.
- A biblioteca preenche o rascunho. O profissional confirma cada alteração. A versão impressa tem destino controlado pelo sistema operacional. A auditoria atesta a releitura do relatório na API, sem confirmação de arquivo ou impressão física.
- O [teste complementar](../scripts/browser/pro-followup.cjs) passou após o ajuste em Chromium com API em memória. Exercitou os períodos, aplicação de uma proposta em privado, personalização do modelo e preparação da folha de impressão com interceptação de window.print.

### 21/12/2026 · Atendimento profissional

- [Suporte por assunto](../.docs/product/acompanhamento.md) entre Pro e Admin com migração 020, quatro operações, uma solicitação aberta por conta e assunto, histórico paginado e transições auditadas.
- Em Apps/api, NODE_ENV=test node --test test/support.test.js test/contract.test.js passou em seis casos. Foram exercitados acesso negado, isolamento de contas, rejeição de texto, repetição simultânea, transições inválidas e rollback ao falhar a auditoria.
- Pro e Admin passaram nas verificações equivalentes a npm --prefix Apps/Pro run lint, npm --prefix Apps/Pro run build com destino temporário e npm --prefix Apps/Pro test com 26 e quatro casos respectivamente. No ensaio integrado seguinte, a abertura no PRO e as decisões no Admin passaram pelo Chromium. A validação da agenda também simulou uma falha HTTP e recuperação por nova tentativa.

## Objetivos simultâneos · 21/12/2026

[Plano por profissional e histórico privado](../.docs/product/objetivos.md) implementado em Pro, Tutors, Kids e API. Em ambiente sintético, `NODE_ENV=test node --test Apps/api/test/care-plan.test.js` passou 2/2, incluindo migração com registro existente, pausa automática, acesso revogado, visibilidade, isolamento do histórico e conflito. `NODE_ENV=test node --test Apps/Pro/test/care.test.mjs Apps/Kids/test/preferences.test.mjs` passou 6/6. TypeScript em Pro passou. Lint Pro sem erros, com aviso na limpeza de efeito em Patient.tsx durante a rodada. O cenário de navegador foi ampliado em [pro-followup.cjs](../scripts/browser/pro-followup.cjs) para a rodada integrada. Sem migração de dados reais.

## 21/12/2026 · Equipe

A aba Equipe apresenta as [conversas autorizadas](../.docs/product/conversas.md) do paciente. Lint sem avisos após ajuste na limpeza da agenda, 26 testes e build passaram. No Chromium, o autor enviou a mensagem, o segundo profissional leu e perdeu o acesso após o encerramento pelo Tutors. A atualização automática a cada 30 segundos usa apenas a aba visível. A jornada testa também a atualização manual.

## 21/12/2026 · Oficina e retorno à consulta

[Oficina](../.docs/product/studio.md) cobre edição, envio, resposta no Kids e resultados privados. A guia Histórico inclui preparo local da consulta, linha do tempo e espera. Agenda permite série com revisão de datas e registro de falta. Relatórios permitem cabeçalho na impressão. TypeScript e lint do PRO passaram. Dos 26 testes, dois inicialmente recusaram login com o ambiente de produção herdado. Repetição com NODE_ENV=test passou 26/26. A [jornada sintética](../scripts/browser/journey.cjs) ganhou seleção de figura, envio e lista de espera. A primeira execução de testes da API encontrou uma migração paralela incompleta. Após correção, studio, followup e contract passaram 4/4. O prazo é de validade da atividade com quantidade total de rodadas. Não há recorrência diária automática de prescrição nem carregamento de imagens externas.

## 26/12/2026 · Prática profissional e compatibilidade

A [Oficina e acompanhamento](../.docs/product/studio.md) inclui anamnese e evolução por especialidade, seleção por profissional, limites de jogo do Kids, comparação mensal privada e coordenação por dupla. As atas, planos e propostas passam pela conversa autorizada, com os mesmos controles de revogação e retenção. A [compatibilidade](../.docs/api/compatibilidade.md) documenta a leitura pelos clientes anteriores.

NODE_ENV=test node --test Apps/api/test/{practice,contract,team-chat}.test.js passou 4/4 e NODE_ENV=test node --test Apps/api/test/compatibility.test.js passou 3/3. No PRO, a execução inicial herdou NODE_ENV=production e dois testes de acesso com dados sintéticos falharam. Na repetição com NODE_ENV=test, 28/28 passaram. Lint, TypeScript e build passaram. Uma anotação de dependência em zod foi ignorada pelo Rollup.

Na mesma configuração Vite de produção com API de ensaio local, o arquivo JS de entrada passou de 370,70 kB para 324,54 kB, ou de 114,61 kB para 101,08 kB em gzip. Notas, relatórios, família, oficina, equipe e plano carregam sob demanda. A medição se refere à entrada, sem incluir os recursos baixados ao abrir as seções. Não houve medição de latência real. Roteiros clínicos e termos exigem revisão humana antes do uso com pacientes.
