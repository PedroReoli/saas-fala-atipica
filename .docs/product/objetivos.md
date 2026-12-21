# Objetivos simultâneos no plano da equipe

[Documentação](../README.md) / [Produto e jornadas](README.md)

Em **Pro → criança → Plano**, cada profissional pode criar e editar até cinco objetivos por criança. A seleção numerada abre uma posição livre ou um objetivo salvo. Uma troca com alterações pendentes pede confirmação. Cada posição tem versão independente, texto, orientação à família, jogo e situação. A edição começa privada.

- **Em andamento** compartilha com os profissionais vinculados e os responsáveis. O Kids recebe só o identificador do jogo entre as sugestões.
- **Concluído** continua visível para os mesmos adultos. O Kids só mantém o jogo se outro objetivo ativo o recomendar.
- **Pausado** fica restrito ao autor. A remoção do vínculo pausa todos os objetivos do profissional. Um novo vínculo permite ao autor retomar a edição sem republicá-los automaticamente.

**Ver versões anteriores** consulta até 20 revisões privadas por posição, inclusive após troca do objetivo. Apenas o autor com vínculo e licença vigentes tem acesso. O limite controla volume de revisões, sem definir prazo legal de guarda. A política de retenção e descarte deve incluir as revisões e suas cópias. O log de auditoria registra ator, criança e operação, sem reproduzir os textos.

## Compatibilidade da API v1

Sob `/children/:childId`, GET e POST em `/care-plan/goals` usam `slot` de 1 a 5. A leitura exibe até 25 itens. POST usa `version: 0` para criar e a versão atual para alterar. Um conflito retorna 409. GET em `/care-plan/goals/history?slot=2` lê as revisões anteriores da posição 2 em ordem decrescente. GET em `/recommendations?scope=all` lista os jogos distintos de todos os objetivos ativos.

Os clientes anteriores continuam usando `/care-plan` e `/recommendations` para a posição 1. A [migração 024](../../Apps/api/migrations/024-goal-slots.sql) transfere os registros anteriores para essa posição sem alterar suas versões. Uma atualização exige cópia recuperável anterior e API atualizada antes dos clientes. Voltar ao banco antigo descarta as alterações posteriores ao backup. Ensaie em cópia antes de qualquer decisão de retorno.

[Implementação](../../Apps/api/src/care/care-plan.js) · [Testes de integração e migração](../../Apps/api/test/care-plan.test.js)

## Observações privadas

O PRO usa **Comparar observações por habilidade** na posição selecionada. Informe habilidade, horizonte de curto, médio ou longo prazo, número de oportunidades e ocorrências. A API registra o autor, a criança, a posição e a versão do objetivo em GET e POST de /children/:childId/care-plan/observations. Somente o autor vinculado consulta seus registros, mesmo com o objetivo compartilhado.

A tela calcula a porcentagem observada e exibe o registro anterior da mesma habilidade, horizonte e versão, se presente na página atual de até 30 registros. Confira os denominadores antes de interpretar diferenças. Não há pontuação diagnóstica nem comparação entre crianças.
