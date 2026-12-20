# FalaAtípica · Kids

Jogos para crianças em Expo e React Native.

A partir da raiz, siga o [guia de instalação](../../.docs/operations.md) e execute `npm run kids`. Para testar a integração, inicie `npm run api` em outro terminal.

[Navegação](src/navigation/AppNavigator.tsx) · [Jogos](src/screens/DashboardScreen.tsx) · [Integração](src/sync/client.ts) · [Imagens](src/assets/images/README.md)

## Endereço da API

Em desenvolvimento, o endereço padrão é `http://127.0.0.1:3001/api`. Para mudar a porta, copie [.env.example](.env.example) para `.env.local` nesta pasta, ajuste `EXPO_PUBLIC_API_BASE_URL` e reinicie o Expo. A API local escuta apenas na própria máquina. Dispositivos físicos exigem um canal de desenvolvimento isolado. Defina a variável antes de exportar ou gerar uma versão de distribuição. O aplicativo exige uma URL explícita fora do modo de desenvolvimento.

## Verificação local

Finalizar uma partida e conferir o resultado do lado da família. Reiniciar o aplicativo para verificar a persistência. A fila de rodadas concluídas usa AsyncStorage por origem, conta e criança. A sessão nativa usa SecureStore e a web exige novo login após recarregar. A fila não é cifrada. Usar apenas perfis sintéticos em ambiente isolado.

Na raiz, execute `npm --prefix Apps/Kids test` e `npm --prefix Apps/Kids run typecheck`. Para verificar a fila na web, siga a [S07](../../.SPRINTS/07-kids.md).

[Etapa de evolução](../../.SPRINTS/07-kids.md) · [Índice de documentação](../../.docs/README.md)

## Onze jogos, uma rodada por vez

O [catálogo](src/screens/choices.ts) oferece Igual ou Diferente, Cena Certa, Adivinha, Palavras, Memória Auditiva, Monte a Frase e os cinco jogos abaixo. Em **Área do responsável**, escolha Começar, Explorar ou Desafiar. O nível vale para a sessão. Use **Pausar** para descansar, recomeçar ou sair antes de concluir. A opção **Concluir** guarda uma rodada no aparelho. O contador de rodadas confirmadas só muda após a consulta ao servidor.

| Jogo | Como brincar | O que muda com o nível |
| --- | --- | --- |
| Trilha das Sílabas | Toque em **Bater** uma vez por sílaba, como em “ga · to”. Use **Desfazer** para retirar uma batida e **Conferir** para revisar. | O conjunto passa de palavras de duas sílabas a palavras de até quatro. |
| Casa das Rimas | Veja ou ouça uma palavra e escolha a figura cujo nome termina com o mesmo som, como gato e pato. | Há de duas a quatro opções por desafio. |
| Cesto das Coisas | Encha o cesto com os animais, alimentos ou móveis pedidos. Toque nas figuras em qualquer ordem. | O cesto pede duas a quatro figuras e a tela mostra também objetos de outros grupos. |
| Antes e Depois | Escolha as cenas em ordem, como semente, broto e flor. | A primeira cena vem pronta no início. Depois, monte histórias de três ou quatro cenas. |
| Mapa dos Bichos | Use as setas para levar o pássaro ao ninho. O botão **Ouvir** descreve as posições por linha e coluna. | O mapa cresce de duas para quatro linhas e colunas. Qualquer caminho que chegue ao ninho vale. |

Nos cinco jogos, **Ouvir** repete a tarefa. **Dica** apresenta uma pista e **Mais ajuda** mostra o próximo passo. A voz é opcional. Os desenhos, palavras, números e indicações de posição ficam disponíveis sem áudio. Não há tempo limite nem exigência de arrastar. O aplicativo usa a voz do aparelho e não pede gravação de fala.

Cada desafio registra a primeira resposta ou se foi preciso corrigir uma escolha. Repetir um erro no mesmo desafio não aumenta o total. Consultar dicas, desfazer batidas antes de conferir e explorar o mapa não contam como erro. Os resultados descrevem a partida. A adequação do conteúdo, das pronúncias e da dificuldade ainda precisa de revisão supervisionada em português brasileiro.

[Regras dos cinco jogos](src/games/explore/rules.ts) · [Figuras locais e desenhos SVG](src/games/explore/Picture.tsx) · [Testes de regras e fila](test/explore.test.mjs) · [Roteiro de navegador](../../scripts/browser/kids.cjs)

## Referências de projeto

- O [guia do Institute of Education Sciences, recomendação 2](https://ies.ed.gov/ncee/wwc/PracticeGuide/21) e o [material sobre consciência fonológica](https://ies.ed.gov/ncee/wwc/Intervention/274) orientaram a escolha de separar sílabas e comparar rimas. São materiais de referência em inglês. Não constituem validação clínica destes jogos.
- O [guia de acessibilidade cognitiva do W3C](https://www.w3.org/TR/coga-usable/) orientou as instruções curtas, o apoio por imagens e a ajuda em etapas. Os critérios das [WCAG 2.2](https://www.w3.org/TR/WCAG22/) orientaram alternativas ao arraste, identificação dos controles e retorno por texto. Ainda é preciso observar o uso com leitores de tela e em aparelhos físicos.
- O projeto usa [Expo SDK 57 e React Native 0.86](https://expo.dev/changelog/sdk-57). Para conferir a cadeia após uma instalação limpa, siga o [guia de atualização do Expo](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/) e rode `npx expo install --check` em cada aplicativo. Verifique a auditoria com `npm --prefix Apps/Kids audit --include=dev --audit-level=high` a partir da raiz. O código de saída desse comando aplica o limite de severidade escolhido. Confira também os alertas moderados do relatório.
