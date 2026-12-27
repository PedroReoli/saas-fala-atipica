# FalaAtípica · Site

[Aplicativos](../README.md) · [Documentação](../../.docs/README.md) · [Scripts](../../scripts/README.md)

## Jornada comercial

O [PRO](src/app/profissionais/page.tsx) explica a licença e o convite familiar. [Parcerias](src/app/parcerias/page.tsx) recebe propostas de pilotos e [Patrocínio](src/app/patrocinio/page.tsx) apresenta modalidades de apoio. Os [rascunhos](src/contact.ts) abrem no aplicativo de e-mail. Nenhuma conta ou cobrança é criada no site.

A página [Projeto](src/app/sobre/page.tsx) usa a imagem enviada por Pedro e referencia as matérias do [UniFOA](https://www.unifoa.edu.br/noticias/egresso-plataforma-apoiar-criancas-fala/) e do [Correio da Manhã](https://www.correiodamanha.com.br/sul-fluminense/educacao/2026/07/303632-egresso-do-unifoa-cria-plataforma-de-auxilio-infantil.html). Não há download externo ao abrir a página. Não atribuir à pesquisa acadêmica resultados clínicos.

## Apresentações comerciais

A [galeria na página inicial](src/presentations/Gallery.tsx) abre quatro apresentações para projeto, famílias, instituições e psicólogos. Veja o [guia dos 28 slides](../../.docs/product/apresentacoes.md) e os [critérios de redação](../../.docs/references/apresentacoes.md). Dados de demonstração e imagens ficam no próprio pacote. Os links de fontes só navegam ao serem acionados. A [página acadêmica antiga](src/app/apresentacao/page.tsx) continua fora do sitemap e encaminha à apresentação atual.

## Jornada móvel

Até 710 px, a página inicial abre uma demonstração interativa com três palavras e imagens do próprio Kids. A atividade roda no navegador, sem conta, pontuação, gravação de áudio ou envio de respostas. O visitante pode tentar de novo ou mudar de página. A barra inferior dá acesso ao início, apps, projeto e contato. A tela de aplicativos agrupa as informações por público e mantém links diretos para cada perfil. No computador, a abertura conserva as telas e o passo a passo.

Veja [início](../../.SPRINTS/evidencias/prontidao/inicio-390.png) e [perfis](../../.SPRINTS/evidencias/prontidao/perfis-390.png). O [teste no navegador](../../scripts/browser/site.cjs) verifica os quatro tamanhos, as três palavras, repetição, troca de perfil, contato, teclado e acessibilidade automatizada. O [teste de imagens](../../scripts/browser/images.cjs) exige decodificação dos arquivos e marca legível sem cortar a palavra.

[Início](src/app/page.tsx) · [Conteúdo dos módulos](src/products.ts) · [Metadados](src/publication.ts) · [Guia de operação](../../.docs/operations/operations.md)

A partir da raiz, use `npm run site` para desenvolvimento e `npm run ops -- build site dev web` para exportar em uma pasta isolada. O pacote não consome dados da API. O endereço do aplicativo de e-mail é o contato público de Pedro. Conferir a titularidade e a disponibilidade antes de publicar. Nenhuma mensagem é enviada pelo site.

Não definir FALA_SITE_ORIGIN no desenvolvimento padrão. A ausência de uma origem válida mantém todas as rotas em noindex. Apenas após validar o domínio, a configuração pode receber uma origem HTTPS sem caminho. O build produz canônica e entradas de sitemap apenas para início, aplicações, sobre, parcerias, profissionais, patrocínio, privacidade e quatro apresentações. Servir caminhos com barra final, index.html por pasta e status 404 para páginas ausentes.

As imagens em [demo](public/images/demo) são capturas das aplicações com contas sintéticas. Cada roteiro de navegador aceita o caminho do pacote e um caminho de imagem como argumentos. Revisar a imagem antes de incorporá-la. Não substituir por imagens de participantes.

[Ensaios e limitações](../../.SPRINTS/11-site.md)

## Ciência, demonstrações e colaboração

- [Ciência](src/app/ciencia/page.tsx) publica o [catálogo](src/references.json). A âncora `/ciencia/#FA03` identifica uma obra também na [bibliografia](../../.docs/references/bibliografia.md).
- [Jogos](src/app/jogos/page.tsx) apresenta onze amostras locais para adultos. Veja os [testes](test/games.mjs) e a [matriz](../../.docs/references/matriz.md).
- [Pesquisa](src/app/pesquisa/page.tsx) separa o TCC, o artigo, a cobertura jornalística e o piloto.
- [Confiança](src/app/confianca/page.tsx) explica acesso, privacidade e limites. [Colaboradores](src/app/colaboradores/page.tsx) abre uma proposta no e-mail do visitante.

As cinco páginas fazem parte das 16 rotas elegíveis para indexação se a origem estiver configurada. As cinco rotas históricas continuam fora do sitemap.
