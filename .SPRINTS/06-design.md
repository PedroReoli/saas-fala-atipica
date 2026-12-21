# S06 · Redesenho e acessibilidade

[Quadro](README.md) · [Etapa anterior](05-api-data.md) · [Próxima etapa](07-kids.md) · [Guia relacionado](../.docs/product/design.md)

**Objetivo** — Validar uma jornada por perfil antes de expandir a reformulação.

**Depende de** — S05 para estados e permissões. Protótipos podem usar dados sintéticos antes disso.

**Skills sugeridas** — `frontend-design`, `design-dna`, `frontend`, `testar`. Conferir o [roteador](../.agents/SKILLS-ROUTER.json) e abrir apenas as pertinentes à tarefa.

## Por onde começar

Usar o [guia de interface](../.docs/product/design.md). Recolher telas do MVP antes da troca. Preservar as cores e a ideia central, com liberdade para refazer toda a composição.

## Ordem de execução

- [x] **S06.1** · Mapear passos e escolhas de iniciar uma rodada, entender o dia, concluir sessão e consultar uma turma. Remover duplicações e separar tarefas de uso raro.
- [x] **S06.2** · Prototipar as quatro jornadas com estados de primeira utilização, carregamento, sem conexão, erro, acesso negado e sucesso. Testar antes de expandir o catálogo visual.
- [x] **S06.3** · Criar tokens da paleta e escala de texto, espaço e foco. Documentar pares de cores legíveis. Reutilizar padrões de ação, formulário, navegação, alerta e diálogo nas plataformas adequadas.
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

### 20/12/2026 · EM VALIDAÇÃO

Codex aplicou `frontend-design` e `testar` à [bancada de jornadas](evidencias/design/index.html). `subagentes` separou os componentes móveis e web e o inventário anterior ao Kids. A [direção de interface](../.docs/product/design.md) contém os passos por perfil, decisões de cor e comandos.

- dd06705 · Playwright com Chromium 160, movimento reduzido, 4 perfis × 6 estados × 3 larguras (320, 768, 1440). As 72 combinações couberam sem rolagem horizontal. Ações com Enter, imagens carregadas e nota mantida no modo offline. Axe em 320 px não sinalizou violações nos grupos automatizados wcag2a, wcag2aa, wcag21a e wcag21aa. A primeira execução pelo pacote exigiu definir CHROME para o executável instalado, pois a revisão esperada 1260 não estava no cache. Repetição retornou 0.
- 889ff22 · Componentes em fixtures Expo web, 320 e 1366 px. Teclado, estado sem rede, retorno, rascunho e texto a 200%. Sem novos erros de tipos. Permanecem 10 no Kids e 4 no Tutors.
- Não houve teste com participantes, leitores de tela ou aparelhos físicos. Revalidar a navegação nas implementações reais. Reverter por componente se houver regressão em uma jornada.
- Fixture web em TypeScript estrito, ESLint e Vite passou. Chromium verificou foco ao fechar, teclado, rótulos, retorno após erro e alvos de 44 px. Oito passagens de axe sem violações detectadas, incluindo 320 px com texto ampliado.
