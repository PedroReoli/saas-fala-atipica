# Imagens dos jogos do Kids

O [catálogo atual](../pictograms.ts) concentra os pictogramas. Esta pasta mantém o acervo do MVP, inclusive as fotos de cenas e variações ainda usadas. Veja o [padrão de desenho](../../../../../scripts/browser/pictograms/README.md).

As imagens são incluídas no pacote pelas chamadas estáticas de `require` dos serviços. A presença de um PNG na pasta não garante que a atividade o carregue.

| Atividade | Mapeamento em uso | Conteúdo da rodada | Referência de criação do MVP |
| --- | --- | --- | --- |
| Adivinha | [adivinhaService](../../services/adivinhaService.ts) | [Categorias e alternativas](../../../mockup-data/adivinha.json) | [Imagens disponíveis](adivinha/) |
| Igual ou Diferente | [igualDiferenteService](../../services/igualDiferenteService.ts) | [Objetos e variações](../../../mockup-data/igual-diferente.json) | [Proposta de ilustração](igual-diferente/README.md) |
| Cena Certa | [cenaCertaService](../../services/cenaCertaService.ts) | [Cenas](../../../mockup-data/cena-certa.json) | [Proposta de cenas](cena-certa/README.md) |
| Palavras | [palavrasService](../../services/palavrasService.ts) | [Palavras](../../../mockup-data/palavras.json) | [Proposta de categorias](palavras/README.md) |

Ao alterar uma imagem, confira o nome e a caixa do arquivo, a chave do serviço e o conteúdo da atividade. Em Igual ou Diferente, confira também as variações em [realistas](igual-diferente/realistas/). Gere novamente o pacote e abra a rodada correspondente sem rede. Verifique se as alternativas continuam reconhecíveis no menor tamanho de tela.
