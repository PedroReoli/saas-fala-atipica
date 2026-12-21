# FalaAtípica · Kids

[Aplicativos](../README.md) · [Documentação](../../.docs/README.md) · [Scripts](../../scripts/README.md)

Jogos para crianças em Expo e React Native.

A partir da raiz, siga o [guia de instalação](../../.docs/operations/operations.md) e execute `npm run kids`. Para testar a integração, inicie `npm run api` em outro terminal.

[Navegação](src/navigation/AppNavigator.tsx) · [Jogos](src/screens/DashboardScreen.tsx) · [Integração](src/sync/client.ts) · [Imagens](src/assets/images/README.md)

## Primeiro acesso

O responsável já vinculado gera um convite no Tutors para uma conta infantil cadastrada. Em **Primeiro acesso com convite**, informe o código junto com as credenciais da conta destinatária. Nos próximos acessos, entre sem o código. Após perda de resposta, tente entrar sem código antes de pedir outro convite. A API exige acompanhamento ativo. O Kids não vende licenças.

## Endereço da API

Em desenvolvimento, o endereço padrão é `http://127.0.0.1:3001/api`. Para mudar a porta, copie [.env.example](.env.example) para `.env.local` nesta pasta, ajuste `EXPO_PUBLIC_API_BASE_URL` e reinicie o Expo. A API local escuta apenas na própria máquina. Dispositivos físicos exigem um canal de desenvolvimento isolado. Defina a variável antes de exportar ou gerar uma versão de distribuição. O aplicativo exige uma URL explícita fora do modo de desenvolvimento.

## Verificação local

Finalizar uma partida e conferir o resultado do lado da família. Reiniciar o aplicativo para verificar a persistência. A fila de rodadas concluídas usa AsyncStorage por origem, conta e criança. A sessão nativa usa SecureStore e a web exige novo login após recarregar. Na web, o aplicativo cifra novas rodadas com chave não exportável no IndexedDB. Confira os [limites e os registros anteriores](../../.docs/product/avatar.md#rodadas-offline-na-web). Usar apenas perfis sintéticos em ambiente isolado.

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
- O projeto usa [Expo SDK 57 e React Native 0.86](https://expo.dev/changelog/sdk-57). Para conferir a cadeia após uma instalação limpa, siga o [guia de atualização do Expo](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/) e rode `npx expo install --check` em cada aplicativo. Verifique a auditoria com `npm --prefix Apps/Kids audit --include=dev --audit-level=high` a partir da raiz. O código de saída desse comando aplica o limite de severidade escolhido. Confira também o corte moderado descrito abaixo.

## Rodadas nativas pendentes

O [adaptador nativo](src/sync/storage.native.ts) cifra o conteúdo de novas rodadas com AES-GCM do [Expo Crypto](https://docs.expo.dev/versions/latest/sdk/crypto/). A chave local fica no [SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/) com a opção WHEN_UNLOCKED_THIS_DEVICE_ONLY. A identificação da origem, da conta, da criança e da rodada permanece no índice local e vincula o conteúdo cifrado à entrada correspondente. O logout preserva partidas não entregues. O aparelho continua exigindo proteção de acesso.

Registros JSON anteriores continuam legíveis até sincronizar. Antes de atualizar, sincronize e confira a fila. Se houver falha de leitura, mantenha o aparelho e os dados preservados. Perder a chave ou limpar o aplicativo pode tornar irrecuperáveis as rodadas ainda sem recibo. O teste local usa um cofre simulado. Validar com dados sintéticos a reabertura após bloqueio, o modo avião, a atualização da versão anterior e a retomada no aparelho antes do piloto.

## Compatibilidade do aplicativo

Use Node 22.23.5 e instale pelo lock. A [verificação móvel](../../.github/workflows/mobile.yml) executa npm audit incluindo desenvolvimento com corte moderado, a verificação do Expo, a tipagem, os testes e a exportação Android e iOS. Para repetir a exportação na pasta do aplicativo, defina EXPO_PUBLIC_API_BASE_URL como https://ensaio.example.invalid/api e execute `node_modules/.bin/expo export --platform android --platform ios --max-workers 1 --output-dir dist`. O domínio de teste não oferece serviço. A exportação exige HTTPS externo e admite HTTP em loopback para os ensaios. O backup automático Android está desabilitado na configuração.

Os ajustes de [minimatch](https://github.com/advisories/GHSA-g3hv-75wg-m249) e [css-what](https://github.com/advisories/GHSA-4x64-245j-54h4) usam substituições de versão limitadas a @expo/fingerprint 0.20.17 e css-select 5.2.2. Excedem as faixas originalmente declaradas nesses consumidores. Os [testes de compatibilidade](test/mobile.test.mjs) exercitam caminhos ignorados e seletores de SVG. Ao atualizar o Expo ou react-native-svg, reavaliar as duas substituições e removê-las quando a cadeia original passar nos testes e na auditoria.

O pacote JavaScript do Hermes exige validação posterior em um aplicativo assinado. Conferir identificadores aprovados, assinatura, leitura de tela, atualização sobre versão anterior e funcionamento sem rede em aparelhos Android e iOS. A verificação automática não envia pacotes a lojas ou serviços de build.
