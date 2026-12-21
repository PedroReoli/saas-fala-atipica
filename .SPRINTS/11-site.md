# S11 · Site e comunicação

[Quadro](README.md) · [Etapa anterior](10-institution.md) · [Próxima etapa](12-release.md) · [Guia relacionado](../.docs/product/design.md)

**Objetivo** — Explicar a proposta por público e permitir um próximo passo real.

**Depende de** — S06–S10 para retratar apenas funções disponíveis.

**Skills sugeridas** — `copy-textos`, `copy-vendas`, `frontend-design`, `anti-ai-slop`, `seo`, `auditoria-site`. Conferir o [roteador](../.agents/SKILLS-ROUTER.json) e abrir apenas as pertinentes à tarefa.

## Por onde começar

Comparar a [home](../.old-archives/mvp/site-1b1dec6/src/components/templates/LandingPageTemplate.tsx) com a [página de aplicações](../Apps/site/src/app/aplicacoes/page.tsx). Levantar cada promessa, dado e destino de botão. Usar o [guia editorial e visual](../.docs/product/design.md).

## Ordem de execução

- [x] **S11.1** · Criar inventário de frases, públicos, fontes e disponibilidade. Retirar números sem origem, percentuais internos, afirmações de eficácia sem comprovação e repetições.
- [x] **S11.2** · Reescrever abertura, tarefas, demonstração, perfis, privacidade, perguntas e contato. Diferenciar interesse em piloto de contratação. Validar o destino da ação principal.
- [x] **S11.3** · Construir páginas com imagens reais do produto usando conteúdo fictício. Preservar as cores e reduzir distrações. Manter animações apenas quando ajudarem a compreender uma interação.
- [x] **S11.4** · Consolidar informações dos módulos em uma fonte. Revisar páginas acadêmicas, doação, parcerias e pesquisa. Mapear redirecionamentos antes de alterar endereços públicos.
- [x] **S11.5** · Revisar campos, consentimento, confirmação, falha e destino de formulários. Separar análise de usabilidade de dados públicos. Testar com destino controlado, sem envio real.
- [x] **S11.6** · Comparar peso inicial, carregamento e navegação com S01. Verificar títulos, descrição, indexação, links, rotas exportadas, dispositivos móveis, teclado e movimento reduzido.

## Aceite verificável

| Cenário | Resultado a demonstrar |
| --- | --- |
| Visitante novo | Explica a quem o produto serve e encontra a ação disponível sem orientação |
| Confiança | Cada alegação verificável tem evidência aprovada. Nenhuma tela expõe dados de participantes ou oferece função indisponível |
| Exportação | Rotas críticas abrem por link direto e recarga. O visitante recebe confirmação apenas quando o destino confirma o envio |

## Se houver falha

Preservar caminhos anteriores por redirecionamento seguro. Remover a afirmação ou ocultar a função pendente se faltar comprovação. Manter artefato web anterior apto para reversão.

**Revisão sugerida** — Produto, conteúdo, acessibilidade e representantes dos públicos.

## Registro da execução


### Inventário antes de editar

- Home e aplicações duplicavam as descrições dos módulos, alegavam um sistema completo, delimitavam idade sem validação e usavam percentuais de desenvolvimento. Layout dependia de fontes de rede e carregava animações. A exportação da S01 falhou na análise de usabilidade. Não usar os registros de pesquisa, fotos acadêmicas ou percentuais como evidência comercial.
- Início, aplicações, sobre e parcerias conservam caminho, HTML estático 200 e links internos sem autenticação. Canonical próprio e sitemap apenas com origem HTTPS definida para publicação. Por padrão todas as páginas têm noindex e o robô pode ler a diretiva. Nenhum host foi pressuposto.
- Apresentação, linha do tempo, doação, usabilidade e análise preservam caminho com aviso 200, sem indexação nem sitemap ou redirecionamento automático. Não há dados de pesquisa ou pagamentos na página. A rota inexistente mantém 404.
- Ação escolhida é escrever para o endereço de solicitação de acesso já presente no Kids. O link abre o aplicativo de e-mail. Não há coleta pelo site, confirmação de envio, contratação nem promessa de vaga. Validar a caixa e responsabilidade pelo atendimento antes da publicação.

### Execução em validação

As skills de equipe foram subagentes, copy-textos, copy-vendas, anti-ai-slop, cro, marketing-psychology, seo, seo-tecnico, frontend-design, auditoria-site e testar. Sobre antes alegava aprovação, parceiros e expansão sem comprovação. Parcerias usava formulário e promessa de suporte. Saíram a arrecadação por serviço externo, slides, pesquisa e análise de respostas. [Fonte dos aplicativos](../Apps/site/src/products.ts) e [telas](../Apps/site/public/images/demo) usam os quatro pacotes e contas fictícias. Não houve envio de dados. Revisar direitos das imagens e destino de contato antes de expor publicamente.

- A primeira tentativa de importar o arquivo de fonte pelo CSS falhou. Com o pacote local da família tipográfica, Next 15.5.31 gerou as nove rotas e 404, incluindo a página que impedia o build da S01. Verificação de 71 arquivos, 1.997.680 bytes no total. A pasta pública caiu de 24 MiB para 932 KiB ao retirar objetos 3D e imagens sem uso. Não houve build bem-sucedido na S01 para comparar tempos equivalentes.
- Quatro testes de metadados. `node scripts/browser/site.cjs <pasta-payload>` com Chromium 160 em loopback mediu 23.166 bytes de HTML e 694.111 bytes iniciais na home, sem compressão HTTP. Uma carga por largura, 137 a 219 ms. Medidas locais sem inferência sobre tráfego real. [Início em 320](evidencias/site/inicio-320.png) e [1440](evidencias/site/inicio-1440.png). Em 320, 390, 768 e 1440 as nove rotas passaram com acesso direto, recarga, teclado, movimento reduzido, links, 404 e axe. O cabeçalho não cobre mais o título.
- Não houve publicação, teste com participantes, Search Console ou validação de entrega de e-mail. O destino de acesso do Kids foi reaproveitado e requer confirmação editorial. O audit do site após correções compatíveis ainda indicava um alerta alto e sete moderados. Reavaliar na S12.

### 20/12/2026 · Licença profissional, autoria e patrocínio

O [início no computador](evidencias/licencas/site-1440.png) prioriza a solicitação profissional. No [celular](evidencias/licencas/inicio-390.png) a amostra de Palavras continua disponível, com acesso direto ao PRO. A página [Projeto](evidencias/licencas/sobre-390.png) apresenta a imagem enviada por Pedro, o TCC e os dois textos jornalísticos conferidos nas páginas do UniFOA e do Correio da Manhã. [Licença PRO](evidencias/licencas/profissionais-390.png), [patrocínio](evidencias/licencas/patrocinio-390.png) e pilotos institucionais têm rascunhos de e-mail próprios. O visitante decide se envia pelo aplicativo dele. Sem disparos, cadastro ou cobrança automática.

Conferidos em miniaturas os desenhos e cenas do Kids, a correspondência das três palavras e as marcas. Refeitas as capturas do PRO e do Tutors com contas sintéticas. Os roteiros decodificaram os recursos dos seis builds web. O site passou em lint, quatro testes, build Next e verificação da exportação. O primeiro ciclo de navegador passou em quatro larguras. Após os ajustes dos botões e capturas, um processo foi interrompido por SIGTERM. A repetição completa no mesmo build passou nas 11 rotas com recarga, 404, links, teclado e axe a 320, 390, 768 e 1440 px. Os testes conferem os dois endereços externos exatos e os assuntos e destinatários comerciais. Veja o [resumo da execução](evidencias/licencas/execucao.txt). A entrega de e-mail e a implantação pública não foram testadas.

### 20/12/2026 · Privacidade e portal

O [aviso de privacidade](evidencias/equipe/privacidade-390.png) distingue demonstração, aplicativos e patrocínio e oferece um rascunho de contato. Conferidas as matérias previamente autorizadas no teste de links. Passaram lint, quatro testes de publicação, build estático, 12 rotas, 404, navegação por teclado, 20 imagens e axe a 320, 390, 768 e 1440 px. Não houve envio de mensagem nem validação jurídica.

## 21/12/2026 · Aplicativos e privacidade

Incluída [captura do avatar](../Apps/site/public/images/demo/avatar.png), textos de produto e explicação do extrato de conta. A exportação com domínio de exemplo gerou os quatro links de entrada. Lint, quatro testes, build e verificação da saída passaram. O [ensaio web](evidencias/local/execucao.txt) validou as 12 rotas em quatro larguras. Não houve publicação.
