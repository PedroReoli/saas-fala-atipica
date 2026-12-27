# Apresentações do FalaAtípica

[Produto](README.md) · [Site](../../Apps/site/README.md) · [Decisões científicas](../references/decisoes.md)

Na página inicial, abra **Slides** ou role até **Por onde você quer começar?**. Há quatro apresentações independentes. Os caminhos abaixo são relativos à origem do site e funcionam na exportação estática. Durante a demonstração, use exemplos fictícios e não peça dados de saúde por e-mail.

| Caminho | Pergunta de abertura | O que mostrar | Convite final |
| --- | --- | --- | --- |
| `/apresentacoes/projeto/` | E se o primeiro pedido vier por um gesto? | Foto de Pedro, origem no UniFOA e o caminho de uma escolha do Kids até a conversa com a equipe. | Conhecer a trajetória do projeto. |
| `/apresentacoes/familias/` | A criança apontou para uma banana. E agora? | Prancha, história da rotina, livro, diário e orientação no Tutors. | Conversar com o profissional que libera o acesso. |
| `/apresentacoes/instituicoes/` | Quem está na turma Girassol? | Turmas, aprovação da matrícula, recursos, limites de acesso e exemplo de sala. | Propor um piloto com perfis fictícios. |
| `/apresentacoes/psicologos/` | Como a criança pediu ajuda? | Registro contextual, comparação, fichas para casa e separação entre notas privadas e devolutiva. | Solicitar uma demonstração do PRO. |

Cada apresentação tem sete telas, sem avanço automático. Use os botões ou deslize na horizontal. Com o foco na apresentação, use as setas, Home e End. A URL mantém a posição, por exemplo `#slide-4`. O índice em **Roteiro e fontes** permite voltar a uma pergunta. O botão de tela cheia depende do navegador. Para imprimir, prefira paisagem, sem cabeçalhos do navegador. O [script de verificação](../../scripts/browser/slides.cjs) também produz os quatro PDFs localmente.

## O que o sistema entrega

| Módulo | Demonstração recomendada | Limite que precisa ficar claro |
| --- | --- | --- |
| [Kids](universo.md) | Escolha dois símbolos, amplie cartões, crie uma história e experimente Ache a figura. Veja também [jogos](jogos.md) e [avatar](avatar.md). | Personalização da prancha e história na sessão pelo adulto. A brincadeira extra não gera uma pontuação clínica. |
| [Tutors](familia.md) | Abra uma situação no espaço de acolhimento. Compare guardar no diário e compartilhar com um profissional. | O convite profissional define o acesso. O diário não circula automaticamente. |
| [PRO](acompanhamento.md) | Imprima uma ficha sem dados pessoais, compare meses da mesma habilidade e prepare uma devolutiva. | A série soma oportunidades observadas. Não confundir a frequência com ganho de linguagem. [Conversas](conversas.md) e [objetivos](objetivos.md) respeitam o vínculo. |
| [Institution](unidades.md) | Organize turmas e [recursos](recursos.md), convide uma família e confira a matrícula. | A licença da instituição não dá acesso ao prontuário. |
| [Admin](../admin/central.md) | Revise um pedido de licença, indicadores do piloto e alertas de operação. | Um sinal recente de backup não comprova recuperação. |
| [API](../api/api.md) | Teste dois perfis no Sandbox e confira o isolamento dos dados. | O Swagger da API persistente grava alterações. O Sandbox tem estado temporário próprio. |
| [Site](../../Apps/site/README.md) | Abra o jogo demonstrativo pelo celular e escolha uma apresentação. | O contato abre um rascunho de e-mail. Não cria conta, matrícula ou licença. |

## Procedência e edição

A foto fornecida pelo autor, as telas com perfis fictícios e os pictogramas do Kids foram selecionados do acervo local. As imagens são prévias anteriores a parte das mudanças recentes. Não representam depoimentos ou resultados de participantes. Antes de divulgar, conferir direitos das imagens legadas e atualizar as capturas na mesma versão dos aplicativos.

O [catálogo](../../Apps/site/src/presentations/catalog.ts) define nomes e cores. O [conteúdo](../../Apps/site/src/presentations/content.ts) separa cada roteiro, imagem e destino. A [navegação](../../Apps/site/src/presentations/Deck.tsx) e os [estilos](../../Apps/site/src/app/presentations.css) são comuns. Atualize sitemap, verificador e testes se os caminhos mudarem. A rota histórica singular continua distinguindo os slides acadêmicos originais das apresentações atuais.

[Referências de redação e acessibilidade](../references/apresentacoes.md) · [Origem acadêmica](../references/origem.md) · [Mercado](../references/mercado.md)
