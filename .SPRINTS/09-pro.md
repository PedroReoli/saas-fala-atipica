# S09 · Pro

[Quadro](README.md) · [Etapa anterior](08-tutors.md) · [Próxima etapa](10-institution.md) · [Guia relacionado](../.docs/product.md)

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
