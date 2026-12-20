# FalaAtípica · Tutors

Acompanhamento da criança por pais e responsáveis em Expo e React Native.

A partir da raiz, siga o [guia de instalação](../../.docs/operations.md) e execute `npm run tutors`. Para testar a integração, inicie `npm run api` em outro terminal.

[Navegação](src/navigation/AppNavigator.tsx) · [Progresso](src/family/Activity.tsx) · [Agenda](src/family/Family.tsx)

## Endereço da API

Em desenvolvimento, o endereço padrão é `http://127.0.0.1:3001/api`. Para mudar a porta, copie [.env.example](.env.example) para `.env.local` nesta pasta, ajuste `EXPO_PUBLIC_API_BASE_URL` e reinicie o Expo. O Socket.IO usa a mesma origem. A API local escuta apenas na própria máquina. Dispositivos físicos exigem um canal de desenvolvimento isolado. Defina a variável antes de exportar ou gerar uma versão de distribuição. O aplicativo exige uma URL explícita fora do modo de desenvolvimento.

## Verificação local

Testar com duas crianças fictícias. Confirmar a seleção e o horário da consulta. A sessão fica em memória. Uma falha na leitura oculta os dados e oferece nova consulta. Cada perfil usa um componente novo e ignora respostas de perfis anteriores.

[Etapa de evolução](../../.SPRINTS/08-tutors.md) · [Índice de documentação](../../.docs/README.md)
