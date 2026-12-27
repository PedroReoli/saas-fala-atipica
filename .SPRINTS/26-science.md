# Ciência e demonstrações · 27/12/2026

[Quadro](README.md) · [Referências](../.docs/references/README.md) · [Site](../Apps/site/README.md)

Escopo local. Cinco páginas públicas conectam as perguntas das famílias, o artigo, as demonstrações dos jogos, os acessos e o canal de colaboração. As 23 referências do núcleo científico têm chaves estáveis. O [histórico](../.docs/references/historico.md) separa as revisões, os limites e as pendências. Consulte a [matriz](../.docs/references/matriz.md) para reproduzir os testes direcionados.

Sem deploy, migração, coleta de dados de participantes ou compilação Expo.

## Conferências locais

- `npm run check` passou com 31 testes de repositório. `npm run check:docs` e `npm run check:architecture` passaram. O verificador ainda sinaliza o script preexistente de 831 linhas em `auto/Usabilidade/analise-usabilidade.py` para revisão.
- `npm --prefix Apps/site run lint`, `npm --prefix Apps/site test`, `npm --prefix Apps/site run build` e `npm --prefix Apps/site run verify-build` passaram. A última exportação estática local tem 129 arquivos, 21 rotas e 404. O ensaio combinado abaixo passou com 88 testes, contando os 16 do site uma única vez.

```bash
node --test scripts/checks/check-references.test.mjs Apps/site/test/*.mjs Apps/Kids/test/{classic,explore,new-games,support}.test.mjs Apps/Tutors/test/{activity,routines}.test.mjs Apps/Pro/test/{board.test,library}.mjs
```

- Em `node scripts/browser/site.cjs Apps/site/out`, o primeiro ensaio revelou 22 px de transbordamento no Mapa dos Bichos em 320 px. Limitamos a coluna da demonstração e ajustamos o cabeçalho para tablet após revisão visual. As 21 rotas passaram em 320, 390, 768 e 1440 px no Chromium 157. A automação cobre recargas, imagens, links, âncoras, teclado, axe e a repetição de uma demonstração.
- Em um ensaio complementar no Chromium a 320 px, as onze amostras chegaram à conclusão e voltaram ao estado inicial. A primeira tentativa do roteiro procurava clicar duas vezes na banana já desabilitada do Cesto das Coisas. A repetição ignorou a opção indisponível, preservando o teste unitário de entrada duplicada.

## Disponibilidade e limites

`npm run check:references` passou com 23 fontes, 16 DOIs e 121 endereços distintos nos guias e no catálogo. A comparação das referências de cada jogo com a matriz passou. O arquivo BibTeX foi verificado estruturalmente, sem compilador TeX local.

Na última consulta de 27/12, `npm run check:references -- --online` encerrou com pendências. Houve 102 respostas 2xx, 15 respostas 403, uma conexão interrompida no Planalto e três redirecionamentos para HTTP recusados. As recusas envolveram periódicos, o guia FA18, CDC, Moodle, SimplePractice, Khan Academy e ORCID. Os três redirecionamentos vieram dos DOI 10.1044/2022_ajslp-21-00168, 10.1001/jamapediatrics.2019.1197 e 10.1007/s10803-013-2007-4. Manter HTTPS e consultar os registros PubMed indicados no catálogo. A contagem reflete disponibilidade neste ambiente e pode mudar.

A revisão dos textos não comprova eficácia clínica. A monografia e uma ficha histórica ainda dependem de documentação adicional, conforme a [origem do projeto](../.docs/references/origem.md).
