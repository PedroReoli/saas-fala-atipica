# FalaAtípica

O FalaAtípica conecta atividades para crianças, acompanhamento da família e registros de profissionais. A próxima versão incluirá uma visão por grupos para escolas e clínicas.

**Em desenvolvimento · MVP de demonstração**

Use dados fictícios e uma rede local isolada. A autenticação é simulada, há gravações em JSON e algumas telas exibem exemplos quando uma consulta falha. Não use prontuários reais.

[Retomar o trabalho](.SPRINTS/context.md) · [Plano das 12 etapas](.SPRINTS/README.md) · [Documentação](.docs/README.md) · [Guia para o Maia](.docs/operations.md)

## O que existe hoje

| Componente | Tecnologia | Entrada a partir da raiz |
| --- | --- | --- |
| [API local](Apps/api/README.md) | Node.js, Express, Socket.IO, Swagger | `npm run api` |
| [Kids](Apps/Kids/README.md) | Expo, React Native, TypeScript | `npm run kids` |
| [Tutors](Apps/Tutors/README.md) | Expo, React Native, TypeScript | `npm run tutors` |
| [Pro](Apps/Pro/README.md) | React, Vite, TypeScript | `npm run pro` |
| [Site](Apps/site/README.md) | Next.js, exportação estática | `npm run site` |
| [Institution](.SPRINTS/10-institution.md) | Planejado para web | Sem aplicação executável |

## Primeiro uso local

Com Git, Node.js e npm disponíveis, abra o terminal na raiz do clone. As versões compatíveis ainda precisam ser confirmadas em instalação limpa. Use uma pasta descartável para experimentar o MVP.

```cmd
node --version
npm --version
npm run install:all
npm run api
```

Com a API ativa, abra a [verificação de saúde](http://localhost:3001/api/health) e o [Swagger](http://localhost:3001/api/docs). Em outro terminal na raiz, execute `npm run pro`. Para os aplicativos móveis, confira o [endereço da API por dispositivo](.docs/operations.md) antes do teste. A instalação atual usa `npm install` e pode alterar lockfiles.

## Validação disponível

```cmd
npm --prefix Apps/Pro run lint
npm --prefix Apps/Pro run build
npm --prefix Apps/site run lint
npm run build:site
npm --prefix Apps/site run verify-build
```

São comandos declarados no projeto. O teste da API ainda é um placeholder que falha. O menu `npm run ops`, pacotes móveis assinados e publicação automatizada fazem parte do [plano de operações](.SPRINTS/04-operations.md).

## Contribuir

Leia [AGENTS.md](AGENTS.md) e o [padrão de engenharia](.docs/engineering.md). O [TODO](TODO.md) aponta a tarefa atual. O [arquivo histórico](.old-archives/README.md) preserva o material acadêmico e instruções substituídas.
