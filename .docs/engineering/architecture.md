# Arquitetura e fronteiras

[Documentação](../README.md) / [Engenharia e arquitetura](README.md)

<details>
<summary>Nesta página</summary>

- [Onde alterar o sistema](#onde-alterar-o-sistema)
- [Instalação de host único](#instalação-de-host-único)
- [Arquitetura da candidata local](#arquitetura-da-candidata-local)
- [Fronteira de licença](#fronteira-de-licença)
- [Servidor local](#servidor-local)
- [Estado histórico observado no MVP](#estado-histórico-observado-no-mvp)
- [Configuração local validada na S02](#configuração-local-validada-na-s02)
- [Percurso da rodada no MVP](#percurso-da-rodada-no-mvp)
- [Proposta original](#proposta-original)

</details>

A [operação persistente](../release/producao.md) adiciona uma instância com proxy HTTPS, segundo fator administrativo, conta de serviço, estado fora da aplicação e [trilha em volume separado](../privacy/auditoria.md). O [ensaio sintético](../release/hosting.md) continua em memória.

[Índice](../README.md) · [API local](../api/api.md) · [Evolução dos dados](../privacy/data.md)

## Onde alterar o sistema

Comece pelo [mapa dos aplicativos](../../Apps/README.md). O [servidor](../../Apps/api/server.js) compõe seis [domínios da API](../../Apps/api/README.md#domínios-da-api). Os módulos de negócio usam os serviços de core. O verificador de arquitetura acusa importações no sentido inverso. A [política operacional](../../Apps/api/src/core/operating-policy.js) permite que HTTP e Socket.IO verifiquem a manutenção sem importar as rotas administrativas.

```mermaid
flowchart LR
  A[Kids e Tutors] -->|HTTP e Socket.IO| S[API]
  W[PRO, Institution e Admin] -->|HTTP| S
  W --> UI[shared/web]
  S --> D[Domínios]
  S --> C[Core]
  D --> C
  C --> B[(SQLite)]
```

Para mudar comandos e testes, use o [índice de scripts](../../scripts/README.md). Configurações de host, serviços e volumes ficam em [infraestrutura](../../deploy/README.md). As fichas em [.SPRINTS](../../.SPRINTS/README.md) registram o que foi ensaiado em cada revisão.

## Instalação de host único

O [Compose](../release/docker.md) preserva uma API e o SQLite, com proxy Caddy em espaço de rede compartilhado, interfaces estáticas em origens exclusivas, cópias agendadas em serviço sem rede e utilitário de manutenção sob demanda. Cada aplicativo mantém seu próprio lockfile. O [editor de avatar](../product/avatar.md) e as rotinas de comunicação são locais. A [fila web](../../Apps/Kids/src/sync/webQueue.ts) usa uma chave não exportável no IndexedDB. O suporte entre PRO e Admin compartilha apenas rótulos e valores aceitos no [contrato de interface](../../Apps/shared/web/support.ts).

## Arquitetura da candidata local

| Fronteira | Responsabilidade e comunicação |
| --- | --- |
| Kids · Expo | A partida termina em uma gravação local por origem, usuário e criança. O [cliente](../../Apps/Kids/src/sync/client.ts) repete a mesma chave até receber confirmação |
| Tutors · Expo | A [tela da família](../../Apps/Tutors/src/family/Family.tsx) atualiza o perfil por HTTP após aviso Socket.IO, retorno ao primeiro plano ou intervalo de 60 segundos |
| Pro · Vite | [Prontuário](../../Apps/Pro/src/clinical) por vínculo profissional. Agenda e versões privadas permanecem separadas dos resumos liberados |
| Institution · Vite | [Aplicação própria](../../Apps/Institution/src) para membros e turmas. O aceite da família controla a matrícula. Pertencer à equipe não concede acesso clínico |
| Admin · Vite | [Painel](../../Apps/Admin/README.md) separado em 5175. JWT verificado no banco, suporte a identidade Google vinculada e acesso restrito à administração |
| Web compartilhada | [Componentes e transporte](../../Apps/shared/web) validam erros comuns. Cada aplicação valida o conteúdo do seu domínio |
| Site · Next.js | Exportação estática separada das contas, com capturas sintéticas, imagem do autor e contato por e-mail |
| API · Express | Módulos de acesso, atividade, atendimento, gestão e indicadores compartilham um processo e um escritor SQLite local |

O [guia de dados](../privacy/data.md) documenta a escolha do banco e suas limitações. A família e o profissional leem o histórico confirmado pelo servidor. A fila do Kids conserva apenas partidas concluídas. O [relatório](../admin/expansao.md) identifica quais integrações foram exercitadas.

## Fronteira de licença

A [política de acesso](../product/product.md) é aplicada na API. O site abre rascunhos no cliente de e-mail e não concede acesso. O PRO solicita a licença individual e o Admin decide por uma rota separada. A [migração 013](../../Apps/api/migrations/013-pro-licenses.sql) centraliza os vínculos autorizados consultados por HTTP e Socket.IO. A verificação do limite de equipe acontece na transação de aceite. A licença comercial da organização é independente. Veja a [matriz ReoliCode v0.1](reolicode.md).

## Servidor local

Express monta os módulos de negócio em um processo. A camada HTTP lê a identidade da sessão, valida os parâmetros e consulta o vínculo dentro da transação. Os handlers usam declarações preparadas. Uma falha de validação do resultado ou de auditoria desfaz a escrita. [Eventos](../api/events.md) são emitidos depois do commit. O [contrato v1](../api/api.md) e a [matriz de transição](../api/migration.md) registram as operações disponíveis e as lacunas de compatibilidade.

## Estado histórico observado no MVP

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
| Navegação e jogos | [Navegador Kids](../../Apps/Kids/src/navigation/AppNavigator.tsx) e [integração](../../Apps/Kids/src/sync/client.ts) | A fila persiste até a confirmação da API. Limpar o armazenamento apaga pendências |
| Agenda e progresso | [Navegador Tutors](../../Apps/Tutors/src/navigation/AppNavigator.tsx) e [serviço local](../../.old-archives/mvp/tutors-706ff81/services/mocapService.ts) | Respostas locais podem esconder falhas |
| Pacientes e sessões | [Rotas Pro](../../.old-archives/mvp/pro-4fc0043/Routes/index.tsx) e [serviço de dados](../../.old-archives/mvp/pro-4fc0043/services/mockDataService.ts) | Apesar do nome, o serviço faz chamadas HTTP |
| Persistência | [Servidor](../../Apps/api/server.js), [JSON](../../.old-archives/mvp/api-25f3814/services/jsonService.js) e [sockets](../../.old-archives/mvp/api-25f3814/socket/index.js) | Leitura, alteração e escrita em arquivo não formam uma transação |
| Site | [Página](../../Apps/site/src/app/page.tsx) e [composição](../../.old-archives/mvp/site-1b1dec6/src/components/templates/LandingPageTemplate.tsx) | Conteúdo de módulos também aparece em /aplicacoes/ |

## Configuração local validada na S02

A API escuta em `127.0.0.1`. Kids e Tutors usam `EXPO_PUBLIC_API_BASE_URL`. O build do Pro requer `VITE_API_BASE_URL`. Para a porta padrão, a base HTTP é `http://127.0.0.1:3001/api` e o Socket.IO usa a mesma origem sem o caminho `/api`. Em aparelho físico, o endereço aponta para o próprio aparelho. A [validação web](../../.SPRINTS/02-foundation.md) confirmou a configuração dos clientes e ainda falta demonstrar a entrega de eventos autorizados entre dispositivos.

## Percurso da rodada no MVP

No MVP arquivado, o [jogo Palavras](../../.old-archives/mvp/kids-4e961bf/screens/PalavrasGameScreen.tsx) chama `sendProgress`. A [rota Kids](../../.old-archives/mvp/api-25f3814/routes/kids.js) registra a tentativa no arquivo compartilhado. A [rota Tutors](../../.old-archives/mvp/api-25f3814/routes/tutors.js) filtra os registros por criança. O [Pro](../../.old-archives/mvp/api-25f3814/routes/pro.js) também usa histórico. A [regra atual](../../.old-archives/mvp/api-25f3814/utils/helpers.js) arredonda a média simples dos scores e devolve zero para um histórico vazio. Na reformulação distinguir ausência de tentativa de uma tentativa com zero acertos.

## Proposta original

Manter um repositório com pacotes independentes. Começar pela API existente em `Apps/api` e separar rotas, validação, regras, persistência e emissão de eventos por domínio. Uma única operação deve autorizar o vínculo, gravar a tentativa e devolver o identificador confirmado. Enviar a atualização apenas após confirmação. Ao reconectar, os clientes consultam o histórico autorizado.

Na UI, separar renderização, estado do fluxo e acesso aos dados por funcionalidade. Extrair componentes transversais quando houver uso real. Centralizar contratos de transporte, paleta e nomes de eventos onde os consumidores precisarem da mesma semântica. Manter interações nativas específicas no aplicativo que as utiliza.

Evoluir por fluxo testável. Primeiro comparar a implementação antiga com exemplos sintéticos, depois migrar um consumidor por vez. Documentar em uma decisão curta a escolha de provedor de autenticação, banco, estratégia offline e fronteira web de Institution. Registrar alternativas, impacto, autor da decisão e condição de revisão.

## Piloto e orientação inicial

Os clientes de adultos consultam a participação pelo contrato de [beta](../../Apps/api/src/admin/beta.js). Admin usa o espaço de autenticação administrativa. Convite, licença e vínculo de cuidado são decisões independentes. Crianças recebem orientações locais no Kids. A avaliação de uma experiência infantil pode ser feita pelo responsável no Tutors. O [guia compartilhado](../../Apps/shared/web/PilotGuide.tsx) serve PRO, Institution e Admin. Aplicativos Expo mantêm controle local adequado ao dispositivo.

O destino de rede e a identificação visual têm funções diferentes. VITE_FALA_ENV e EXPO_PUBLIC_FALA_ENV identificam o ambiente no build. O servidor continua responsável pela autorização. O modo dev ou um endereço de loopback indica testes. Staging identifica homologação e production identifica produção. O navegador não deve ser usado para inferir permissões.

Em 26/12/2026 o verificador percorreu 254 módulos e 548 relações locais. Não detectou ciclos ou violações nas regras cobertas. O arquivo [de análise de usabilidade](../../auto/Usabilidade/analise-usabilidade.py) de 831 linhas concentra leitura, cálculo de indicadores e exportação. Ele está fora do processo da aplicação. Mantivemos a ferramenta de pesquisa separada, sem mudar seu comportamento. Ao retomar essa automação, revisar a extração de gráficos e planilhas com testes de equivalência. A verificação estática não valida a experiência clínica nem substitui os testes de integração.
