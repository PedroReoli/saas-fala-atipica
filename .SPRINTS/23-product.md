# Prioridades 2 e 3 · 26/12/2026

[Quadro](README.md) · [Retomada](context.md) · [Inventário de impacto](../.docs/privacy/impacto.md)

## Produto

| Área | Entrega e alcance |
| --- | --- |
| [Kids](07-kids.md) | Medalhas, molduras, aventuras, preferências sensoriais, pistas offline e níveis definidos pela equipe. O álbum web dura a sessão. |
| [Tutors](08-tutors.md) | Acolhimento, orientações liberadas, resumo semanal, calendário particular e avisos. |
| [PRO](09-pro.md) | Anamnese, evolução por área, comparação mensal, dificuldade, atas, encaminhamentos e propostas em canais autorizados por dupla. |
| [Institution](../.docs/product/recursos.md) | Planejamento por unidade e mês, capacidade, reservas, faltas e modelos impressos. A titularidade informa totais mensais sem identificar pacientes. |
| [Admin](../.docs/admin/central.md) | Histórico a partir da revisão 040, restrições por licença, retenção de clientes, versões de referência e avisos por perfil. Atualização de indicadores a cada 15 segundos com a aba visível. |

## Operação

- [API](../.docs/api/api.md) com 142 operações em 104 caminhos e [migrações 037 a 040](../.docs/api/compatibilidade.md). A instalação atual permanece SQLite. O [roteiro PostgreSQL](../.docs/engineering/postgresql.md) define critérios e ensaios futuros.
- [Docker](../.docs/release/docker.md) com ensaio periódico de restauração e ponto de recuperação verificado durante atualização. A promoção de uma cópia permanece manual.
- [Laboratório](../.docs/operations/laboratorio.md) com carga contínua limitada ao sandbox. [Comparação visual](../scripts/browser/README.md) com referências locais e confirmação humana.

## Evidências locais

- As fichas de Kids, Tutors e PRO detalham testes, tipos e medições. Admin e Institution passaram em lint, build com TypeScript e cinco testes cada. O Rollup ignorou uma anotação da dependência Zod.
- JavaScript de entrada do Vite em produção, em kB antes e depois do carregamento sob demanda. PRO 370,70 → 324,54. Institution 359,07 → 333,89. Admin 378,14 → 341,75. Os arquivos de seções carregadas posteriormente ficam fora dessa medida. Não foi medida a latência real de uma VPS.
- Chromium com base sintética passou em pro, pro-followup, tutors, tutors-followup, admin, institution, journey e collection. No Institution, duas execuções falharam em seletores do teste. O campo obrigatório foi localizado pelo nome acessível e a espera passou a considerar apenas diálogos expostos. A repetição conferiu a personalização, 83% de utilização e 20% de faltas em 320 px.
- A primeira execução completa da API teve 113 de 114 testes aprovados. Com a expansão do contrato, a jornada atingiu HTTP 429 no logout. O ensaio do contrato e a jornada passaram a usar instâncias HTTP independentes, mantendo o limitador. Os quatro testes do arquivo passaram. A repetição completa com NODE_ENV=test node --test --test-concurrency=3 Apps/api/test/*.test.js passou 115/115. Também passou separadamente o teste da migração 040 com restrições preexistentes.
- A carga contínua de 75 s com 1.000 pacientes fictícios concluiu 148 consultas, p95 de 49 ms e máximo de 76 ms. Medição em memória, anterior à separação dos caminhos de execução contínua e curta. Após a separação, a rodada curta concluiu 80 leituras e a contínua de 12 s concluiu 24. Nove segundos foram corretamente recusados.
- NODE_ENV=test npm run check passou 31 testes. Os testes de Docker, arquitetura, inventário de dependências e script de push passaram 21 testes em conjunto. Os comandos de Docker usaram simulação e ensaio SQLite sintético, sem implantação.

- npm run check:docs verificou 87 guias e 1.472 links locais. npm run check:architecture e git diff --check passaram. A integração opcional de referências visuais teve a sintaxe verificada e o Admin final passou nas duas larguras. A candidata completa exige revisão limpa e não foi gerada nesta árvore de trabalho.

## Limites

Faltam execução em aparelhos físicos, aceite das referências visuais, avaliação com profissionais e famílias, definição de retenção, validação clínica e revisão humana de privacidade. Não houve migração de dados reais, publicação, troca de banco ou execução de pagamentos.
