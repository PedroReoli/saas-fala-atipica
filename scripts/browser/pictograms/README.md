# Pictogramas do Kids

[Scripts de navegador](../README.md) · [Catálogo usado pelo aplicativo](../../../Apps/Kids/src/assets/pictograms.ts) · [Prancha de referência](../../../.SPRINTS/evidencias/figuras/catalogo.png)

Os desenhos originais usam [formas e cores comuns](shapes.cjs), [animais](animals.cjs) e [objetos e cenas](objects.cjs). A [renderização](render.cjs) usa Playwright e Chromium locais, sem exportar o app. Na raiz, use uma pasta nova e, se necessário, informe o executável em CHROME.

```sh
node scripts/browser/pictograms/render.cjs artifacts/revisao-figuras
NODE_ENV=test node --test Apps/Kids/test/classic.test.mjs
```

Cada desenho ocupa uma área lógica de 100 × 100, com contorno de 3,5 unidades, pontas arredondadas e fundo transparente. O PNG final tem 384 × 384 pixels RGBA. A geração rejeita desenhos vazios ou tocando as bordas e grava cada PNG individual sem sobrescrever. A grade mostra as figuras a 106 pixels.

Confira primeiro a silhueta sem a legenda, depois as cores e a identificação em tamanho pequeno. Copie os PNG revisados para a pasta pictograms junto ao catálogo e atualize a prancha. Para novo conceito, inclua uma chave estática no catálogo, revise o teste de quantidade e confira os nomes nos serviços. Reaproveite o símbolo para o mesmo conceito. Preserve variações intencionais nas comparações e fotografias de ações. Veja os [critérios de reconhecimento](../../../.docs/references/evidencias.md).

O [PRO](../../../Apps/Pro/src/clinical/boardModel.ts) mantém a cópia de distribuição dos desenhos em [public/assets/pictograms](../../../Apps/Pro/public/assets/pictograms/) para imprimir cartões sem depender de outro aplicativo instalado. Ao substituir um PNG no catálogo do Kids, sincronize o arquivo correspondente no PRO e nas [ilustrações das apresentações](../../../Apps/site/public/images/slides/) que usem o mesmo nome. O [teste da prancha](../../../Apps/Pro/test/board.test.mjs) compara os 30 arquivos do PRO e do Kids byte a byte.
