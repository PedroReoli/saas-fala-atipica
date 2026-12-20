# FalaAtípica · Site

[Início](src/app/page.tsx) · [Conteúdo dos módulos](src/products.ts) · [Metadados](src/publication.ts) · [Guia de operação](../../.docs/operations.md)

A partir da raiz, use `npm run site` para desenvolvimento e `npm run ops -- build site dev web` para exportar em uma pasta isolada. O pacote não consome dados da API. O endereço do aplicativo de e-mail vem do contato de acesso utilizado pelo Kids. Conferir a titularidade e a disponibilidade antes de publicar. Nenhuma mensagem é enviada pelo site.

Não definir FALA_SITE_ORIGIN no desenvolvimento padrão. A ausência de uma origem válida mantém todas as rotas em noindex. Apenas após validar o domínio, a configuração pode receber uma origem HTTPS sem caminho. O build produz canônica e entradas de sitemap apenas para início, aplicações, sobre e parcerias. Servir caminhos com barra final, index.html por pasta e status 404 para páginas ausentes.

As imagens em [demo](public/images/demo) são capturas das aplicações com contas sintéticas. Cada roteiro de navegador aceita o caminho do pacote e um caminho de imagem como argumentos. Revisar a imagem antes de incorporá-la. Não substituir por imagens de participantes.

[Ensaios e limitações](../../.SPRINTS/11-site.md)
