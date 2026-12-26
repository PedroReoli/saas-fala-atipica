# Kids · Mapa e personalização

[Documentação](../README.md) / [Produto e jornadas](README.md)

Em **Meu avatar** escolha cabelo, roupa, estampa e acessórios, incluindo tranças, cabelo crespo, topete, boné, faixa e a combinação de óculos e aparelho auditivo. A categoria **Companheiro** permite escolher gato, coelho, ursinho ou raposa. Escolha também a cor, ou mantenha sem companhia. As duas opções novas usam o mesmo armazenamento do [avatar](avatar.md). Avatares anteriores abrem sem companheiro. Confirme a mudança em **Usar meu avatar**.

Em **Mapa de aventuras**, cada um dos cinco lugares oferece quatro finais, sem pontuação ou bloqueios. Há pausa e opção de refazer a escolha. **Mudar cenário** permite ajustar a luz e a decoração de cada lugar por sessão. O menu tranquilo remove o cenário e a animação. A comemoração também respeita redução de movimento quando sinalizada pelo sistema.

Em **Área do responsável → Personalizar figuras e rotina**, o adulto pode incluir até seis frases e seis passos adicionais por sessão, com até 48 caracteres por linha e símbolos atribuídos pela posição. As frases aparecem em **Quero dizer**. Os passos formam **Minha sequência** em **Minha rotina**. A voz do aparelho pode reproduzir as frases. Evite dados pessoais. O texto fica apenas na memória do aplicativo e desaparece ao sair ou recarregar. Nenhuma escolha de história ou de aparência é enviada à API.

## Medalhas, folhas e molduras

Em **Meu álbum** a criança recebe uma medalha e uma folha por jogo concluído e salvo no aparelho, história terminada ou trilha completa. Há 17 medalhas, sem limite de tempo ou requisito de acerto. Repetições não rendem folhas extras. A coleção é própria da criança e começa com as experiências feitas nessa versão. As conquistas do servidor permanecem separadas.

A **Loja de molduras** oferece quatro opções para experimentar no avatar. Trocar folhas libera a moldura e a equipa. Voltar a usar uma moldura adquirida é gratuito. Não há dinheiro real, ofertas por prazo, ranking ou transferência entre contas. O modo tranquilo usa contorno contínuo. O responsável pode apagar o álbum local em duas etapas, preservando o histórico do servidor.

No aplicativo nativo, cada álbum fica no SecureStore com chave separada por API, conta e criança. Na web dura somente a sessão aberta. As escolhas não são enviadas ao profissional.

## Exploração sem rede

Com a sessão válida, a Estação dos trens e a Feira das frutas oferecem escolhas e reconto por gestos ou fala. No mapa, a **Trilha das pistas** traz cinco desafios de associação por figuras, sem gravação de resultado clínico. Essas experiências, o álbum e as molduras funcionam localmente. A web precisa ser carregada previamente. Atividades da Oficina continuam exigindo conexão e a fila protegida dos jogos livres continua enviando rodadas após a reconexão.

## Preferências e orientação

Na **Área do responsável**, escolha silêncio, voz lenta com poucas cores ou cores e voz normal. As opções são ajustáveis individualmente. O modo tranquilo reduz enfeites e animações. A velocidade da voz depende do dispositivo. No aplicativo nativo use Salvar neste aparelho para manter preferências.

O Kids consulta GET /children/:childId/practice/difficulty e aplica a faixa indicada na próxima rodada, sem alterar uma partida em andamento. A adaptação pode ser ativada pela equipe ou localmente pelo responsável. Quando não há rede, vale a última faixa recebida na sessão. Antes da primeira consulta bem-sucedida, os jogos livres usam a preferência local entre níveis 1 e 3. A dificuldade é uma orientação de jogo. Não concede acesso a atividades privadas.
