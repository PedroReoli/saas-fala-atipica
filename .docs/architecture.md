# Arquitetura e fronteiras

[Índice](README.md) · [API local](api.md) · [Evolução dos dados](data.md)

## Estado observado no MVP

```mermaid
flowchart LR
  K[Kids · Expo] -->|HTTP| A[API Express]
  T[Tutors · Expo] -->|HTTP| A
  P[Pro · Vite] -->|HTTP| A
  A <--> J[(Apps/Mockup · JSON)]
  A --> S[Socket.IO]
  S --> K
  S --> T
  S --> P
  W[Site · Next.js] --> F[Formulários externos]
```

O desenho representa dependências no código. A entrega de eventos entre dispositivos ainda precisa ser reproduzida. Kids e Tutors também têm dados locais. O site tem ciclo de build independente. Institution só aparece na proposta e no conteúdo de apresentação.

| Mudança | Ler primeiro | Atenção |
| --- | --- | --- |
| Navegação e jogos | [Navegador Kids](../Apps/Kids/src/navigation/AppNavigator.tsx) e [integração](../Apps/Kids/src/hooks/useAPIIntegration.ts) | A tentativa offline pode ficar sem sincronização |
| Agenda e progresso | [Navegador Tutors](../Apps/Tutors/src/navigation/AppNavigator.tsx) e [serviço local](../Apps/Tutors/src/services/mocapService.ts) | Respostas locais podem esconder falhas |
| Pacientes e sessões | [Rotas Pro](../Apps/Pro/src/Routes/index.tsx) e [serviço de dados](../Apps/Pro/src/services/mockDataService.ts) | Apesar do nome, o serviço faz chamadas HTTP |
| Persistência | [Servidor](../Apps/api/server.js), [JSON](../Apps/api/services/jsonService.js) e [sockets](../Apps/api/socket/index.js) | Leitura, alteração e escrita em arquivo não formam uma transação |
| Site | [Página](../Apps/site/src/app/page.tsx) e [composição](../Apps/site/src/components/templates/LandingPageTemplate.tsx) | Conteúdo de módulos também aparece em /aplicacoes/ |

## Configuração local validada na S02

A API escuta em `127.0.0.1`. Kids e Tutors usam `EXPO_PUBLIC_API_BASE_URL`. O build do Pro requer `VITE_API_BASE_URL`. Para a porta padrão, a base HTTP é `http://127.0.0.1:3001/api` e o Socket.IO usa a mesma origem sem o caminho `/api`. Em aparelho físico, o endereço aponta para o próprio aparelho. A [validação web](../.SPRINTS/02-foundation.md) confirmou a configuração dos clientes e ainda falta demonstrar a entrega de eventos autorizados entre dispositivos.

## Percurso da rodada

O [jogo Palavras](../Apps/Kids/src/screens/PalavrasGameScreen.tsx) chama `sendProgress`. A [rota Kids](../Apps/api/routes/kids.js) registra a tentativa no arquivo compartilhado. A [rota Tutors](../Apps/api/routes/tutors.js) filtra os registros por criança. O [Pro](../Apps/api/routes/pro.js) também usa histórico. A [regra atual](../Apps/api/utils/helpers.js) arredonda a média simples dos scores e devolve zero para um histórico vazio. Na reformulação distinguir ausência de tentativa de uma tentativa com zero acertos.

## Evolução proposta

Manter um repositório com pacotes independentes. Começar pela API existente em `Apps/api` e separar rotas, validação, regras, persistência e emissão de eventos por domínio. Uma única operação deve autorizar o vínculo, gravar a tentativa e devolver o identificador confirmado. Enviar a atualização apenas após confirmação. Ao reconectar, os clientes consultam o histórico autorizado.

Na UI, separar renderização, estado do fluxo e acesso aos dados por funcionalidade. Extrair componentes transversais quando houver uso real. Centralizar contratos de transporte, paleta e nomes de eventos onde os consumidores precisarem da mesma semântica. Manter interações nativas específicas no aplicativo que as utiliza.

Evoluir por fluxo testável. Primeiro comparar a implementação antiga com exemplos sintéticos, depois migrar um consumidor por vez. Documentar em uma decisão curta a escolha de provedor de autenticação, banco, estratégia offline e fronteira web de Institution. Registrar alternativas, impacto, autor da decisão e condição de revisão.
