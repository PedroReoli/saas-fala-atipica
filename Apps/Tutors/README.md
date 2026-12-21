# FalaAtípica · Tutors

[Aplicativos](../README.md) · [Documentação](../../.docs/README.md) · [Scripts](../../scripts/README.md)

Acompanhamento da criança por pais e responsáveis em Expo e React Native.

A partir da raiz, siga o [guia de instalação](../../.docs/operations/operations.md) e execute `npm run tutors`. Para testar a integração, inicie `npm run api` em outro terminal.

[Navegação](src/navigation/AppNavigator.tsx) · [Progresso](src/family/Activity.tsx) · [Agenda](src/family/Family.tsx)

## Endereço da API

Em desenvolvimento, o endereço padrão é `http://127.0.0.1:3001/api`. Para mudar a porta, copie [.env.example](.env.example) para `.env.local` nesta pasta, ajuste `EXPO_PUBLIC_API_BASE_URL` e reinicie o Expo. O Socket.IO usa a mesma origem. A API local escuta apenas na própria máquina. Dispositivos físicos exigem um canal de desenvolvimento isolado. Defina a variável antes de exportar ou gerar uma versão de distribuição. O aplicativo exige uma URL explícita fora do modo de desenvolvimento.

## Verificação local

Testar com duas crianças fictícias. Confirmar a seleção e o horário da consulta. A sessão fica em memória. Uma falha na leitura oculta os dados e oferece nova consulta. Cada perfil usa um componente novo e ignora respostas de perfis anteriores.

[Etapa de evolução](../../.SPRINTS/08-tutors.md) · [Índice de documentação](../../.docs/README.md)

## Conversa depois do jogo

Em **Hoje**, a pergunta sobre a última brincadeira é um convite à conversa. A criança pode apontar, escolher, responder de outro jeito ou fazer uma pausa. Essa sugestão depende apenas do nome do jogo. A orientação compartilhada pelo profissional aparece separadamente e o atalho para conversar só aparece quando há um contato vinculado.

Em **Progresso**, confira quantas rodadas de cada jogo chegaram e a duração somada nos últimos sete dias do calendário local. O [cálculo](src/family/activityRules.ts) considera as 100 rodadas sincronizadas mais recentes e sinaliza quando a janela está incompleta. A duração descreve o uso do jogo. Não há meta diária, comparação entre crianças ou interpretação clínica do tempo.

### Referências consultadas em 20/12/2026

O [guia do UNICEF sobre brincar](https://www.unicef.org/brazil/media/8431/file/guia-cuidando-crianca-alteracoes-desenvolvimento.pdf#page=33) orienta a respeitar o ritmo da criança. Esse princípio guiou as perguntas opcionais. O [painel familiar da Khan Academy](https://support.khanacademy.org/hc/en-us/articles/360039664491-What-can-I-do-from-the-Khan-Academy-Parent-Dashboard) oferece acompanhamento por criança e histórico de atividade. No Tutors, a família vê apenas o perfil selecionado e as rodadas recebidas.

Execute `npm --prefix Apps/Tutors test` na raiz. Os testes cobrem datas locais, semanas parciais, novos jogos e revogação de vínculo. O [roteiro web](../../scripts/browser/tutors.cjs) inclui troca de perfil com resposta atrasada e conferência da duração na semana.

## Compatibilidade do aplicativo

Use Node 22.23.5 e instale pelo lock. A [verificação móvel](../../.github/workflows/mobile.yml) executa npm audit incluindo desenvolvimento com corte moderado, a verificação do Expo, a tipagem, os testes e a exportação Android e iOS. Para repetir a exportação na pasta do aplicativo, defina EXPO_PUBLIC_API_BASE_URL como https://ensaio.example.invalid/api e execute `node_modules/.bin/expo export --platform android --platform ios --max-workers 1 --output-dir dist`. O domínio de teste não oferece serviço. A exportação exige HTTPS externo e admite HTTP em loopback para os ensaios. O backup automático Android está desabilitado na configuração.

Os ajustes de [minimatch](https://github.com/advisories/GHSA-g3hv-75wg-m249) e [css-what](https://github.com/advisories/GHSA-4x64-245j-54h4) usam substituições de versão limitadas a @expo/fingerprint 0.20.17 e css-select 5.2.2. Excedem as faixas originalmente declaradas nesses consumidores. Os [testes de compatibilidade](test/mobile.test.mjs) exercitam caminhos ignorados e seletores de SVG. Ao atualizar o Expo ou react-native-svg, reavaliar as duas substituições e removê-las quando a cadeia original passar nos testes e na auditoria.

O pacote JavaScript do Hermes exige validação posterior em um aplicativo assinado. Conferir identificadores aprovados, assinatura, leitura de tela, atualização sobre versão anterior e funcionamento sem rede em aparelhos Android e iOS. A verificação automática não envia pacotes a lojas ou serviços de build.
