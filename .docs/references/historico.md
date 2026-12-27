# Histórico da metodologia

[Referências](README.md) · [Critérios de confiança](decisoes.md) · [Decisões técnicas](../engineering/decisions.md)

As versões abaixo identificam revisões editoriais. São independentes das versões distribuídas dos aplicativos.

| Revisão | O que mudou | Como conferir |
| --- | --- | --- |
| 1 · 26/12/2026 | Separação entre a origem acadêmica, o inventário de fontes externas e a interpretação dos onze jogos. | [Artigo e seis referências históricas](origem.md), [análise dos jogos](evidencias.md), revisão Git `669d892`. |
| 2 · 26/12/2026 | Seleção por população, método e recência. Resultados de cuidadores e crianças interpretados separadamente. Concorrentes usados para comparar recursos. | [Mediação](mediacao.md), [fonoaudiologia](fonoaudiologia.md) e [mercado](mercado.md), revisão `8fd450f`. |
| 3 · 27/12/2026 | As apresentações passaram a contextualizar as telas com exemplos sintéticos e ressalvas sobre o estágio do produto. | [Critérios das apresentações](apresentacoes.md), revisão `8952378`. |
| 4 · 27/12/2026 | Catálogo FA01–FA23 com indicação de peso e data editorial, ABNT e BibTeX, amostras públicas e ligação entre atividade e teste. | [Bibliografia](bibliografia.md), [matriz](matriz.md) e [ensaios locais](../../.SPRINTS/26-science.md). |

## Ao revisar uma fonte

1. Confira a versão publicada, erratas ou retratações, a data da busca e a população. Registre se leu o texto integral, resumo ou apenas trechos quando isso limitar a conclusão.
2. Descreva o resultado que importa, o contexto em que foi medido e o que não se pode inferir. Um desfecho do adulto não equivale a mudança na criança. Uma demonstração no site não mede uso no cotidiano.
3. Preserve o ID. Atualize o [catálogo](../../Apps/site/src/references.json), a [bibliografia](bibliografia.md), o [BibTeX](bibliografia.bib), a matriz e o texto público afetado. Só altere a data de conferência após leitura. Registre aqui o que mudou e por quê.
4. Rode `npm run check:references` e `npm run check:docs`. Para testar disponibilidade, siga o [guia de verificação](../../scripts/checks/README.md). Confira manualmente a pertinência de cada destino alterado.

## Questões abertas

Falta cotejar a monografia completa com o artigo e confirmar a edição de *Manual do autismo*. O guia FA18 foi consultado em trechos indexados. O próximo passo metodológico é revisar as atividades com especialistas e planejar observação consentida conforme o [roteiro de avaliação](evidencias.md). Sem participantes, a clareza das figuras, o interesse e a transferência para a rotina continuam hipóteses.
