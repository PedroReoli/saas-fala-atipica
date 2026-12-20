# S09 · Pro

[Quadro](README.md) · [Etapa anterior](08-tutors.md) · [Próxima etapa](10-institution.md) · [Guia relacionado](../.docs/product.md)

**Objetivo** — Registrar um atendimento e compartilhar o resumo correto sem perder o histórico.

**Depende de** — S05, S06 e jornada familiar da S08.

**Skills sugeridas** — `code-architecture-auditor`, `frontend-design`, `auth-seguranca`, `testes-unitarios`. Conferir o [roteador](../.agents/SKILLS-ROUTER.json) e abrir apenas as pertinentes à tarefa.

## Por onde começar

Começar pelo defeito em [anotações](../Apps/Pro/src/pages/SessionNotesPage.tsx) e pelo conflito de [relatórios](../Apps/Pro/src/pages/ReportsPage.tsx). Mapear no [roteador](../Apps/Pro/src/Routes/index.tsx) as telas incompletas antes de redesenhar a navegação.

## Ordem de execução

- [ ] **S09.1** · Organizar a entrada por agenda do dia, busca de pacientes e próxima sessão. Criar cadastro mínimo e confirmação explícita de vínculo, sem transferência implícita em convites.
- [ ] **S09.2** · Separar detalhes de paciente, histórico e ações clínicas. Exibir contexto do paciente antes de qualquer gravação ou compartilhamento.
- [ ] **S09.3** · Persistir sessões e notas na API. Manter edição em falha, sinalizar conflitos, salvar versão e exibir confirmação apenas após resposta persistida.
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

Usar o [modelo de evidência](README.md#registro-de-evidência). Sem evidência de execução desta etapa.
