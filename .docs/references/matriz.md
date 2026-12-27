# Da referência à atividade

[Referências](README.md) · [Bibliografia comentada](bibliografia.md) · [Análise dos jogos](../product/jogos.md) · [Exemplos do site](../../Apps/site/src/app/jogos/catalog.ts)

Revisão de 27/12/2026. Cada linha liga uma escolha de produto ao seu contexto e a um teste de software. A publicação [FA01](bibliografia.md#fa01) documenta a origem do projeto. Nenhum estudo listado testou os onze jogos atuais. A coluna de teste cobre o comportamento indicado. Diversão, adequação à família, transferência para outra situação e mudança na comunicação exigem [observação com participantes](evidencias.md).

## Kids

O endereço público de cada exemplo é `/jogos/#` seguido do identificador da primeira coluna. O site usa uma amostra fixa de cada mecânica, sem pontuar, persistir respostas ou chamar a API. As rodadas móveis têm seus próprios níveis e regras.

| Jogo e implementação | Fonte e decisão | Limite da interpretação | Teste técnico |
| --- | --- | --- | --- |
| [Igual ou Diferente](../../Apps/Kids/src/games/classic/rounds.ts) · `igual-diferente` | [FA07](bibliografia.md#fa07) inspira comparar objetos pelo nome. [FA05](bibliografia.md#fa05) dá contexto à participação por indicação. | A aparência também pode guiar a resposta. | [Pares e explicação](../../Apps/Kids/test/classic.test.mjs) |
| [Cena Certa](../../Apps/Kids/src/games/classic/rounds.ts) · `cena-certa` | [FA03](bibliografia.md#fa03) e [FA07](bibliografia.md#fa07) orientam explorar relações espaciais com ajuda do adulto. | Escolher uma frase não equivale a descrever livremente. | [Contexto dos personagens](../../Apps/Kids/test/classic.test.mjs) |
| [Adivinha](../../Apps/Kids/src/games/classic/rounds.ts) · `adivinha` | [FA04](bibliografia.md#fa04) e [FA05](bibliografia.md#fa05) inspiram aguardar a escolha por gesto ou figura. | Alternativas favorecem reconhecimento. Nomeação espontânea exige outra observação. | [Rodadas, dicas e novas tentativas](../../Apps/Kids/test/classic.test.mjs) |
| [Palavras](../../Apps/Kids/src/services/palavrasService.ts) · `palavras` | [FA06](bibliografia.md#fa06) dá contexto às brincadeiras com partes escritas. | É possível encaixar por tentativa. | [Acentos, lacunas e desfazer](../../Apps/Kids/test/classic.test.mjs) |
| [Memória Auditiva](../../Apps/Kids/src/games/new/rules.ts) · `memoria-auditiva` | [FA03](bibliografia.md#fa03) inspira brincar em dupla. [FA02](bibliografia.md#fa02) motiva separar tarefas no histórico. | Pode ser resolvido só pela visão. O nome do jogo não define o que o placar mede. | [Pares e repetição](../../Apps/Kids/test/new-games.test.mjs) |
| [Monte a Frase](../../Apps/Kids/src/games/new/rules.ts) · `monte-a-frase` | [FA04](bibliografia.md#fa04) e [FA07](bibliografia.md#fa07) orientam comentar a ação e aguardar. | Uma sequência prevista não esgota as frases possíveis. | [Posições e correção](../../Apps/Kids/test/new-games.test.mjs) |
| [Trilha das Sílabas](../../Apps/Kids/src/games/explore/rules.ts) · `trilha-das-silabas` | [FA06](bibliografia.md#fa06) inspira marcar as partes da palavra. | Toques não registram pronúncia. | [Batidas, desfazer e pistas](../../Apps/Kids/test/explore.test.mjs) |
| [Casa das Rimas](../../Apps/Kids/src/games/explore/rules.ts) · `casa-das-rimas` | [FA06](bibliografia.md#fa06) contextualiza a brincadeira com sons. | Texto e sotaque podem mudar as pistas disponíveis. | [Uma opção prevista por par](../../Apps/Kids/test/explore.test.mjs) |
| [Cesto das Coisas](../../Apps/Kids/src/games/explore/rules.ts) · `cesto-das-coisas` | [FA07](bibliografia.md#fa07) inspira agrupar. [FA04](bibliografia.md#fa04) orienta levar a ideia à rotina. | Outra regra de classificação pode ser coerente para a criança. | [Ordem livre e dupla contagem](../../Apps/Kids/test/explore.test.mjs) |
| [Antes e Depois](../../Apps/Kids/src/games/explore/rules.ts) · `antes-e-depois` | [FA07](bibliografia.md#fa07) e [FA08](bibliografia.md#fa08) inspiram contar em dupla e explorar um livro fora do jogo. | A pesquisa sobre leitura compartilhada não avalia a ordenação digital. | [Ordem causal e recuperação](../../Apps/Kids/test/explore.test.mjs) |
| [Mapa dos Bichos](../../Apps/Kids/src/games/explore/rules.ts) · `mapa-dos-bichos` | [FA03](bibliografia.md#fa03) e [FA07](bibliografia.md#fa07) motivam nomear direções na brincadeira. | Um desvio pode ser exploração intencional. | [Bordas e chegada ao ninho](../../Apps/Kids/test/explore.test.mjs) |

## Da sessão para a rotina

| Funcionalidade | Decisão e cautela | Teste técnico |
| --- | --- | --- |
| [Kids em dupla](../../Apps/Kids/src/games/together.ts) | [FA04](bibliografia.md#fa04) e [FA05](bibliografia.md#fa05) orientam pausa, escolha e participação sem fala. Os convites são opcionais. | [Dois convites por jogo e pistas de participação](../../Apps/Kids/test/new-games.test.mjs) |
| [Tutors na rotina](../../Apps/Tutors/src/family/routines.ts) | [FA20](bibliografia.md#fa20) inspira expandir uma palavra. [FA17](bibliografia.md#fa17) lembra que a mudança do adulto pode ocorrer sem ganho infantil demonstrado. | [Gesto, expansão e pausa](../../Apps/Tutors/test/routines.test.mjs) |
| [Histórico familiar](../../Apps/Tutors/src/family/activityRules.ts) e [orientação do PRO](../../Apps/Pro/src/clinical/activityLibrary.ts) | [FA02](bibliografia.md#fa02) contextualiza a heterogeneidade das tarefas. Manter as observações por atividade é escolha de produto. | [Sem histórico e por jogo](../../Apps/Tutors/test/activity.test.mjs) e [ressalvas da biblioteca](../../Apps/Pro/test/library.mjs) |
| [Prancha do PRO](../../Apps/Pro/src/clinical/boardModel.ts) e [figuras do Kids](../../Apps/Kids/src/support/custom.ts) | [FA05](bibliografia.md#fa05) orienta preservar meios de comunicação. [FA23](bibliografia.md#fa23) ajuda a questionar se uma figura é compreendida. Verificar com a pessoa. | [Correspondência dos arquivos](../../Apps/Pro/test/board.test.mjs) e [edição da mensagem](../../Apps/Kids/test/support.test.mjs) |
| [Demonstrações públicas](../../Apps/site/src/app/jogos/play.ts) | A separação entre jogos e evidência clínica decorre dos limites de [FA01](bibliografia.md#fa01) e [FA02](bibliografia.md#fa02). As amostras explicam a mecânica a adultos. | [Figuras locais, chaves, recuperação e conclusão](../../Apps/site/test/games.mjs) |

## Reprodução local

Na raiz do projeto, com as dependências instaladas e Bash, execute os testes desta matriz sem exportar o Expo.

```bash
node --test Apps/site/test/games.mjs Apps/Kids/test/{classic,explore,new-games,support}.test.mjs Apps/Tutors/test/{activity,routines}.test.mjs Apps/Pro/test/{board.test,library}.mjs
```

Ao mudar uma tarefa, confira também a explicação do [catálogo público](../../Apps/site/src/app/jogos/catalog.ts), a [mediação](mediacao.md) e os limites no [guia do produto](../product/jogos.md). Preserve a chave da fonte se a obra for a mesma.
