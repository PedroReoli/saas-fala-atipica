# S06 · Redesenho e acessibilidade

[Quadro](README.md) · [Etapa anterior](05-api-data.md) · [Próxima etapa](07-kids.md) · [Guia relacionado](../.docs/design.md)

**Objetivo** — Validar uma jornada por perfil antes de expandir a reformulação.

**Depende de** — S05 para estados e permissões. Protótipos podem usar dados sintéticos antes disso.

**Skills sugeridas** — `frontend-design`, `design-dna`, `frontend`, `testar`. Conferir o [roteador](../.agents/SKILLS-ROUTER.json) e abrir apenas as pertinentes à tarefa.

## Por onde começar

Usar o [guia de interface](../.docs/design.md). Recolher telas do MVP antes da troca. Preservar as cores e a ideia central, com liberdade para refazer toda a composição.

## Ordem de execução

- [ ] **S06.1** · Mapear passos e escolhas de iniciar uma rodada, entender o dia, concluir sessão e consultar uma turma. Remover duplicações e separar tarefas de uso raro.
- [ ] **S06.2** · Prototipar as quatro jornadas com estados de primeira utilização, carregamento, sem conexão, erro, acesso negado e sucesso. Testar antes de expandir o catálogo visual.
- [ ] **S06.3** · Criar tokens da paleta e escala de texto, espaço e foco. Documentar pares de cores legíveis. Reutilizar padrões de ação, formulário, navegação, alerta e diálogo nas plataformas adequadas.
- [ ] **S06.4** · Testar teclado, leitores de tela, ampliação, contraste, movimento reduzido e alvos de toque. Conferir o que acontece após voltar, fechar, trocar de conta ou perder a rede.
- [ ] **S06.5** · Conduzir teste sem ensinar o caminho, por perfil. Registrar pontos de hesitação e repetir os casos corrigidos. Comparar com S01.

## Aceite verificável

| Cenário | Resultado a demonstrar |
| --- | --- |
| Primeiro acesso | Participante identifica a ação principal e completa sua tarefa sem orientação verbal no cenário observado |
| Falha de envio | Texto digitado é mantido, nova tentativa é possível e não há mensagem falsa de sucesso |
| Acessibilidade | Conteúdo essencial cabe em tela estreita e permanece operável com teclado ou leitor de tela. Estado não depende só de cor |

## Se houver falha

Retornar ao protótipo da tarefa que falhou antes de replicar o componente. Se a navegação nova regredir uma ação crítica, manter a anterior acessível enquanto corrige.

**Revisão sugerida** — Design, acessibilidade e representantes dos quatro públicos.

## Registro da execução

Usar o [modelo de evidência](README.md#registro-de-evidência). Sem evidência de execução desta etapa.
