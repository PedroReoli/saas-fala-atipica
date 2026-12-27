# Testes em navegador

[Scripts](../README.md) · [Aplicativos](../../Apps/README.md) · [Sequência da candidata](../release/verify-candidate.mjs)

Os cenários usam Playwright e Chromium. Rode a partir da raiz, em série, porque os testes de integração compartilham portas locais. Para usar um Chromium já instalado, defina CHROME com o caminho do executável.

## Jornadas por aplicativo

| Aplicativo | Cenários |
| --- | --- |
| Kids | [Jogos](kids.cjs), [álbum e loja offline](collection.cjs), [avatar](avatar.cjs), [PIN dos ajustes](settings-pin.cjs) e [fila local](queue.cjs) |
| Tutors | [Família](tutors.cjs), [PIN do responsável](tutor-pin.cjs) e [acompanhamento](tutors-followup.cjs) |
| PRO | [Guia e piloto](pilot.cjs), [atendimento](pro.cjs) e [acompanhamento](pro-followup.cjs) |
| Institution | [Organização e recursos](institution.cjs) |
| Admin | [Gestão e auditoria](admin.cjs) |
| Site | [Páginas e imagens](site.cjs) |
| API | [Sandbox do Swagger](sandbox.cjs) |

## Execução e suporte

- A [jornada integrada](journey.cjs) recebe, nessa ordem, os diretórios dos builds web de Kids, Tutors e PRO. Os aplicativos devem apontar para http://127.0.0.1:18309/api.
- Os cenários individuais que usam o [ambiente compartilhado](harness.cjs) recebem a pasta do build do aplicativo. O site recebe a pasta exportada. Os testes do [protótipo](design.cjs), da fila e do sandbox dispensam esses argumentos.
- [Dados sintéticos](fixture.cjs) e [verificação de imagens](images.cjs) são auxiliares utilizados pelos cenários.

## Regressão visual local

O [comparador de telas](visual.cjs) abre a página inicial do site ou a tela de login de Kids, Tutors, Pro, Institution e Admin. Use apenas builds de teste confiáveis. A página roda em contexto novo, com data e idioma fixos, movimento reduzido, sem acesso a APIs ou dados de usuário. O roteiro captura a página inteira em 390 × 844 e 1280 × 900, recusa imagens inválidas, erro de renderização, rolagem horizontal e captura instável.

Exemplo com o pacote de administração em dois momentos diferentes. Na primeira execução, escolha um diretório privado vazio fora do build. Inspecione as duas imagens antes de aceitá-las como referência. Após alterar a interface, gere o novo build e rode o segundo comando no mesmo ambiente.

```sh
node scripts/browser/visual.cjs record artifacts/referencia-local Admin Apps/Admin/dist
node scripts/browser/visual.cjs check artifacts/referencia-local Admin Apps/Admin/dist
```

Substitua Admin pelo nome do pacote e a última pasta por seu diretório exportado, contendo index.html. Para o site use site em minúsculas. O modo record nunca sobrescreve referências. O modo check exige os PNG originais e compara os arquivos byte a byte, informando versão do Chromium e SHA-256. Diferenças retornam código 1 e geram arquivos com o sufixo atual seguido de um identificador. Fontes, navegador, sistema operacional e versão da página afetam a comparação. A aprovação de uma nova referência exige revisão humana. As telas autenticadas continuam cobertas pelos cenários funcionais.

Para incluir a comparação das seis interfaces na validação de uma revisão limpa, execute `FALA_VISUAL_REFERENCE=/caminho/privado/referencias npm run candidate` na raiz. O diretório precisa conter os 12 PNG aprovados no mesmo ambiente. A rotina apenas confere as imagens e interrompe a candidata em caso de ausência ou diferença. Sem essa variável, os cenários funcionais continuam ativos.

## Preparação para a Google Play

A partir da raiz, com os builds web do Kids e Tutors apontando para a API de teste em 127.0.0.1 na porta 18309 e as dependências de navegador instaladas, gere as [artes](store-art.cjs) e as [prévias web](play-store.cjs) em pastas novas. Cada execução recusa sobrescrever a saída correspondente. Os cenários compartilham as portas da demonstração e devem rodar em série.

```sh
node scripts/browser/store-art.cjs artifacts/play-store
NODE_ENV=test node scripts/browser/play-store.cjs /caminho/build-kids Kids artifacts/play-store
NODE_ENV=test node scripts/browser/play-store.cjs /caminho/build-tutors Tutors artifacts/play-store
```

A primeira execução também gera a camada transparente de 1024 px para o ícone adaptativo. Confira o resultado antes de atualizar os arquivos em assets. Veja o [roteiro Android](../../.docs/release/google-play.md) para capturas no aparelho e revisão dos textos.

Veja também o [gerador de pictogramas do Kids](pictograms/README.md).

## Apresentações em PDF

O [verificador de slides](slides.cjs) lê o site exportado e serve os arquivos diretamente ao Chromium por interceptação local, sem abrir porta. A partir da raiz, com as dependências do site e dos scripts de navegador instaladas, use uma pasta de saída nova. Se necessário, indique o executável do Chromium pela variável CHROME.

```sh
npm --prefix Apps/site run build
node scripts/browser/slides.cjs Apps/site/out artifacts/apresentacoes
```

O script verifica sete títulos por apresentação, navegação por botões e teclado, gesto horizontal simulado, entrada e saída da tela cheia, retomada pela URL e largura a 320, 390 e 1440 px. Com o segundo argumento, escreve quatro PDFs de sete páginas, sem substituir arquivos anteriores. Omita o diretório de saída para testar apenas a navegação. Veja os [roteiros](../../.docs/product/apresentacoes.md).
