# Kids · Mapa e personalização

[Documentação](../README.md) / [Produto e jornadas](README.md)

Em **Meu avatar** escolha cabelo, roupa, estampa e acessórios, incluindo tranças, cabelo crespo, topete, boné, faixa e a combinação de óculos e aparelho auditivo. A categoria **Companheiro** permite escolher gato, coelho, ursinho ou raposa. Escolha também a cor, ou mantenha sem companhia. As duas opções novas usam o mesmo armazenamento do [avatar](avatar.md). Avatares anteriores abrem sem companheiro. Confirme a mudança em **Usar meu avatar**.

Em **Mapa de aventuras**, cada um dos cinco lugares oferece quatro finais, sem pontuação ou bloqueios. Há pausa e opção de refazer a escolha. **Mudar cenário** permite ajustar a luz e a decoração de cada lugar por sessão. O menu tranquilo remove o cenário e a animação. A comemoração também respeita redução de movimento quando sinalizada pelo sistema.

## Personalizar a comunicação, o vocabulário e a história

Em **Área do responsável → Personalizar figuras e rotina**, o adulto pode preparar até seis mensagens, seis passos de rotina e seis páginas de uma história. Escreva uma linha por item, até 48 caracteres por linha. Confirme em **Usar nesta sessão**. Fechar a edição descarta mudanças ainda não aplicadas.

- **Quero dizer** mantém os oito pedidos e respostas originais. Cada mensagem adicional pode receber um dos [30 pictogramas do Kids](../../.SPRINTS/evidencias/figuras/catalogo.png). Sem escolha, a prancha usa um ícone padrão pela posição. Reordenar as linhas preserva a figura pelo texto exato. Mensagens idênticas usam o mesmo desenho dentro de cada campo. Ao mudar o texto, confira a associação novamente.
- **Ampliar cartões da prancha** usa uma coluna, ícones e letras maiores. **Ler a prancha só ao pedir** permite escolher em silêncio antes de tocar em **Ouvir escolha**. Se o som estiver desligado, a prancha não lê e o botão não aparece. Essas opções podem ser combinadas com o menu tranquilo.
- **Minha rotina → Minha sequência** mostra os passos adicionais. **Minha história** mostra uma página por vez, com imagem opcional, navegação manual e voz sob demanda. Para começar, experimente o modelo de uma visita com o campo de história vazio. A criança pode voltar ou sair sem concluir.
- **Minha rotina → Ache a figura** aparece quando pelo menos dois desenhos diferentes foram atribuídos às mensagens. O vocabulário usa os nomes dos desenhos escolhidos, sem repetir itens nem reproduzir o texto das mensagens. Por exemplo, “Quero brincar” com uma bola e “Vamos ler” com um livro permitem procurar bola e livro. A leitura da palavra é opcional. É possível trocar de palavra sem acertar. Não há pontos, registro de desempenho ou efeito na dificuldade dos onze jogos.

A [personalização](../../Apps/Kids/src/support/Customize.tsx) existe apenas na sessão atual do Kids. **Remover personalização**, encerrar a sessão ou recarregar o app elimina as escolhas. Não há edição remota pelo PRO, upload de fotos ou envio desse conteúdo à API. Não use dados pessoais. A síntese de voz depende do serviço de fala configurado no dispositivo e pode ler o texto em voz alta. Verifique a adequação dos símbolos e da linguagem com a criança e sua equipe. As histórias são narrativas da rotina criadas pelo adulto, sem validação como protocolo clínico.

## Medalhas, folhas e molduras

Em **Meu álbum** a criança recebe uma medalha e uma folha por jogo concluído e salvo no aparelho, história terminada ou trilha completa. Há 17 medalhas, sem limite de tempo ou requisito de acerto. Repetições não rendem folhas extras. A coleção é própria da criança e começa com as experiências feitas nessa versão. As conquistas do servidor permanecem separadas.

A **Loja de molduras** oferece quatro opções para experimentar no avatar. Trocar folhas libera a moldura e a equipa. Voltar a usar uma moldura adquirida é gratuito. Não há dinheiro real, ofertas por prazo, ranking ou transferência entre contas. O modo tranquilo usa contorno contínuo. O responsável pode apagar o álbum local em duas etapas, preservando o histórico do servidor.

No aplicativo nativo, cada álbum fica no SecureStore com chave separada por API, conta e criança. Na web dura somente a sessão aberta. As escolhas não são enviadas ao profissional.

## Exploração sem rede

Com a sessão válida, a Estação dos trens e a Feira das frutas oferecem escolhas e reconto por gestos ou fala. No mapa, a **Trilha das pistas** traz cinco desafios de associação por figuras, sem gravação de resultado clínico. Essas experiências, o álbum e as molduras funcionam localmente. A web precisa ser carregada previamente. Atividades da Oficina continuam exigindo conexão e a fila protegida dos jogos livres continua enviando rodadas após a reconexão.

## Preferências e orientação

Na **Área do responsável**, escolha silêncio, voz lenta com poucas cores ou cores e voz normal. As opções são ajustáveis individualmente. O modo tranquilo reduz enfeites e animações. A velocidade da voz depende do dispositivo. No aplicativo nativo use Salvar neste aparelho para manter preferências.

O Kids consulta GET /children/:childId/practice/difficulty e aplica a faixa indicada na próxima rodada, sem alterar uma partida em andamento. A adaptação pode ser ativada pela equipe ou localmente pelo responsável. Quando não há rede, vale a última faixa recebida na sessão. Antes da primeira consulta bem-sucedida, os jogos livres usam a preferência local entre níveis 1 e 3. A dificuldade é uma orientação de jogo. Não concede acesso a atividades privadas.
