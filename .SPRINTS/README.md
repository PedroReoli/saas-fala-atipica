# Plano de evolução · 12 etapas

**27/12/2026** · [Ciência, pesquisa e demonstrações dos jogos](26-science.md) em desenvolvimento local.

**27/12/2026** · [Apresentações, acessibilidade e ensaios locais](25-presentations.md) sem migração ou publicação.

**26/12/2026** · [Piloto, jogos e preparação Android](24-pilot.md) até a migração 041.

**26/12/2026** · [Prioridades 2 e 3](23-product.md) até a migração 040. Validação local com dados sintéticos.

**21/12/2026** · [Rodada local S13–S22](13-22-local.md) até a migração 036, com testes descartáveis e limites de validação. O aceite das etapas originais continua separado.

[Onde paramos](context.md) · [Trabalho atual](../TODO.md) · [Documentação](../.docs/README.md)

[Validação local de 21/12](evidencias/local/execucao.txt) · [Docker](../.docs/release/docker.md) · [Rodada de acompanhamento, faturamento e privacidade](evidencias/equipe/execucao.txt) · [Impacto das migrações](../.docs/api/compatibilidade.md)

**Em validação** — [S12](12-release.md). [Preparação de produção](../.docs/release/producao.md) com sete pacotes, site móvel, MFA, recuperação, auditoria e alertas. A revisão humana, aparelhos, credenciais e provisionamento do destino continuam pendentes.

A escala de 0 a 100 divide o plano original em marcos. Ela não mede conclusão, qualidade, prazo ou percentual de código. O diagnóstico da S01 foi concluído. As demais etapas ainda têm critérios em validação. Uma etapa pode exigir mais de uma sprint de execução.

| Etapa | Marco | Estado na retomada | Resultado esperado |
| --- | --- | --- | --- |
| [S01 · Diagnóstico reproduzível](01-baseline.md) | 0–5% | CONCLUÍDO | Reproduzir o MVP e capturar falhas antes de alterar comportamento. |
| [S02 · Repositório e ReoliCode](02-foundation.md) | 5–10% | EM VALIDAÇÃO | Preparar um clone limpo com regras consistentes e configuração privada separada. |
| [S03 · Documentação e backlog](03-documentation.md) | 10–15% | EM VALIDAÇÃO | Permitir que outra pessoa encontre a próxima tarefa, execute o projeto e reconheça uma limitação. |
| [S04 · Menu do Maia e builds](04-operations.md) | 15–25% | EM VALIDAÇÃO | Executar uma operação pelo CMD ou pela linha de comando na VPS com o mesmo resultado. |
| [S05 · Banco, API e segurança](05-api-data.md) | 25–40% | EM VALIDAÇÃO | Completar uma rodada de ponta a ponta com persistência, autorização e Swagger verificáveis. |
| [S06 · Redesenho e acessibilidade](06-design.md) | 40–50% | EM VALIDAÇÃO | Validar uma jornada por perfil antes de expandir a reformulação. |
| [S07 · Kids](07-kids.md) | 50–60% | EM VALIDAÇÃO | Permitir que a criança jogue, receba incentivo e retome sem perder a rodada. |
| [S08 · Tutors](08-tutors.md) | 60–68% | EM VALIDAÇÃO | Mostrar ao responsável o que aconteceu e qual ação pode tomar hoje. |
| [S09 · Pro](09-pro.md) | 68–78% | EM VALIDAÇÃO | Registrar um atendimento e compartilhar o resumo correto sem perder o histórico. |
| [S10 · Institution](10-institution.md) | 78–85% | EM VALIDAÇÃO | Gerir grupos e consultar indicadores sem revelar prontuários ou outros clientes. |
| [S11 · Site e comunicação](11-site.md) | 85–92% | EM VALIDAÇÃO | Explicar a proposta por público e permitir um próximo passo real. |
| [S12 · Homologação e lançamento](12-release.md) | 92–100% | EM VALIDAÇÃO | Demonstrar que a versão candidata pode ser operada, monitorada e recuperada. |

## Ordem de trabalho

1. Abrir a ficha, verificar dependências e confirmar o resultado esperado. Conferir os roteadores e usar as skills pertinentes conforme [AGENTS.md](../AGENTS.md).
2. Escolher uma entrega pequena por vez. Definir executor, revisor, capacidade disponível e espaço para testar e corrigir. Não há velocidade histórica validada. Se faltar capacidade, adiar funcionalidades opcionais antes de reduzir testes ou proteção de dados.
3. Marcar um item somente com resultado observado. Em bloqueio, registrar o motivo e o próximo passo independente. Ao retomar, confirmar branch, revisão, arquivos tocados e evidências ainda válidas.
4. Ao encerrar uma etapa, atualizar a ficha, este quadro, o [TODO](../TODO.md) e a [retomada](context.md). Consolidar no guia permanente apenas os contratos que mudaram. Registrar trabalho transferido e uma melhoria para a etapa seguinte.

## Registro de evidência

Copiar o bloco para o fim da ficha em execução. Uma linha por cenário. Usar referências sanitizadas, sem capturas de usuários reais, tokens, arquivos de ambiente ou dados clínicos.

```text
Data / revisão / ambiente / pacote
Item e resultado esperado
Executor e revisor
Comando ou roteiro e dados sintéticos
Resultado observado / código de saída / evidência
Estado (pendente, em execução, bloqueado, validado)
Risco restante / como desfazer / próximo passo
Decisão de aceite e responsável, quando aplicável
```

**Exemplo fictício de registro parcial.** S04.5, build de teste do Pro em Windows. A pasta de saída já existia antes da execução e o comando terminou com erro. Estado bloqueado. Não entregar o artefato antigo. Próxima ação do executor é reproduzir em diretório limpo e guardar o primeiro erro. O item segue aberto.

## Para concluir o plano

Cada fluxo essencial precisa funcionar com dados persistentes e isolamento comprovado. A validação inclui usuários representativos, builds repetíveis, documentação reproduzível, proteção dos dados, observabilidade e recuperação ensaiada. A aprovação de produção é uma decisão explícita por versão e ambiente.
