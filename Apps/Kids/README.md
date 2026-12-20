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
