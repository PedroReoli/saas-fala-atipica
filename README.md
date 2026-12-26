# FalaAtípica

[Documentação](.docs/README.md) · [Guia para assistentes](.docs/engineering/agents.md) · [Aplicativos](Apps/README.md) · [Scripts](scripts/README.md) · [Infraestrutura](deploy/README.md) · [Arquitetura](.docs/engineering/architecture.md)

[Pesquisa, referências e limites das evidências](.docs/references/README.md)

[Site para celular](.SPRINTS/evidencias/prontidao/inicio-390.png) · [Preview e Push no T3](.docs/operations/operations.md#atalhos-no-t3) · [Preparação de produção](.docs/release/producao.md) · [Pendências](TODO.md)

O FalaAtípica conecta atividades para crianças, acompanhamento da família e registros de profissionais. Escolas e clínicas podem organizar equipes e turmas no módulo institucional.

**Em desenvolvimento · dados sintéticos**

Use dados fictícios e uma rede local isolada. A API v1 já exige sessões e vínculos. Os aplicativos usam o contrato local com perfis sintéticos. Consulte a [transição](.docs/api/migration.md). Não use prontuários reais.

[Retomar o trabalho](.SPRINTS/context.md) · [Plano das 12 etapas](.SPRINTS/README.md) · [Documentação](.docs/README.md) · [Guia para o Maia](.docs/operations/operations.md)

A [candidata de desenvolvimento](.docs/release/producao.md) reúne sete pacotes, incluindo o [painel administrativo](Apps/Admin/README.md). A publicação permanece bloqueada. Veja os [testes e bloqueios da S12](.SPRINTS/12-release.md) e o [roteiro de reprodução](.docs/operations/operations.md#reproduzir-a-candidata-de-desenvolvimento).

## Docker

Use `./fala check` para validar a configuração local. A primeira instalação privada é feita com `./fala install`. O [guia Docker](.docs/release/docker.md) descreve a instalação por domínio, o primeiro acesso, os volumes e a recuperação. O ensaio em contêiner continua pendente.

Conheça o [editor de avatar e as rotinas](.docs/product/avatar.md), o [acompanhamento e o suporte](.docs/product/acompanhamento.md) e a [autenticação da equipe](.docs/privacy/mfa.md).

## O que existe hoje

| Componente | Tecnologia | Entrada a partir da raiz |
| --- | --- | --- |
| [API local](Apps/api/README.md) | Node.js, Express, Socket.IO, Swagger | `npm run api` |
| [Admin](Apps/Admin/README.md) | React, Vite, TypeScript | `npm run ops -- start Admin` |
| [Kids](Apps/Kids/README.md) | Expo, React Native, TypeScript | `npm run kids` |
| [Tutors](Apps/Tutors/README.md) | Expo, React Native, TypeScript | `npm run tutors` |
| [Pro](Apps/Pro/README.md) | React, Vite, TypeScript | `npm run pro` |
| [Site](Apps/site/README.md) | Next.js, exportação estática | `npm run site` |
| [Institution](Apps/Institution/README.md) | React, Vite, TypeScript | `npm run institution` |

## Operações

Na raiz, execute `npm run ops` ou abra [FalaAtipica.cmd](FalaAtipica.cmd) no Windows. Comece pela opção 01 e veja o [guia do Maia](.docs/operations/operations.md). Instalação, builds e publicação são operações separadas.

## Primeiro uso local

Use um clone descartável e uma porta livre. A [matriz de execução](.SPRINTS/01-baseline.md) usou Node 22.23.5 e npm 10.9.9 no Linux. Comece pela API na raiz do projeto.

```sh
node --version
npm --version
npm --prefix Apps/api ci --include=dev
npm run ops -- database init
npm run ops -- database init --confirm
npm run ops -- start api
```

Confira o endereço impresso no terminal. Na porta padrão, abra [health](http://127.0.0.1:3001/api/health) e [Swagger](http://127.0.0.1:3001/api/docs). Se a porta estiver ocupada, siga o [guia de operação](.docs/operations/operations.md) antes de abrir o endereço. Use Ctrl+C para encerrar.

## Validação

```sh
node scripts/checks/check-repository.mjs
npm run check
npm --prefix Apps/api test
```

Consulte [falhas conhecidas e capturas](.SPRINTS/01-baseline.md) e [comandos por pacote](.docs/operations/operations.md). Consulte [limites e testes do menu](.SPRINTS/04-operations.md).

## Contribuir

Leia [AGENTS.md](AGENTS.md) e o [padrão de engenharia](.docs/engineering/engineering.md). O [TODO](TODO.md) aponta a tarefa atual. O [arquivo histórico](.old-archives/README.md) preserva o material acadêmico e instruções substituídas.
