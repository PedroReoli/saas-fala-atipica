<p align="center">
  <img src="Apps/site/public/images/logos/falaatipica-logo.png" width="116" alt="Símbolo do FalaAtípica, um cérebro formado por quatro peças coloridas">
</p>

<h1 align="center">FalaAtípica</h1>

<p align="center">
  <strong>Aprender, expressar e celebrar</strong><br>
  Jogos e atividades de comunicação infantil para a criança, a família e a equipe que as acompanha.
</p>

<p align="center">
  <a href="#como-funciona">Conhecer o projeto</a> ·
  <a href="#primeiro-uso-local">Experimentar a API</a> ·
  <a href=".docs/README.md">Documentação</a> ·
  <a href=".docs/references/README.md">Pesquisa</a>
</p>

<p align="center">
  <img src=".SPRINTS/evidencias/piloto/Kids/02-avatar.png" width="29%" alt="Kids com opções de personalização do avatar">
  &nbsp;
  <img src=".SPRINTS/evidencias/piloto/Kids/03-comunicacao.png" width="29%" alt="Prancha Quero dizer com escolhas como pedir ajuda e fazer uma pausa">
  &nbsp;
  <img src=".SPRINTS/evidencias/piloto/Tutors/04-orientacoes.png" width="29%" alt="Tutors com o plano da equipe e as orientações para casa">
</p>

<p align="center">
  <sub>Prévias web do piloto com dados fictícios, anteriores à última revisão visual.</sub><br>
  <a href=".SPRINTS/evidencias/piloto/visao-geral.png">Ver as dez telas</a> ·
  <a href=".SPRINTS/evidencias/figuras/catalogo.png">Explorar os 30 pictogramas</a>
</p>

> [!IMPORTANT]
> **Em preparação para testes.** Use somente dados fictícios em ambiente isolado. A publicação em produção permanece bloqueada. Consulte as [pendências de homologação](TODO.md) e as [validações do piloto](.SPRINTS/24-pilot.md).

## Como funciona

Uma criança aponta para a figura de uma bola. Em casa, um adulto acompanha o gesto, comenta “A bola rolou!” e espera. Na próxima conversa com a equipe, a família pode contar se a criança tomou a iniciativa, usou uma figura ou precisou de uma pista.

O FalaAtípica aproxima esses momentos. O profissional propõe uma atividade, a família escolhe como incorporá-la à rotina e a criança pode participar por gesto, símbolo ou fala. Os [11 jogos](.docs/product/jogos.md) incluem [22 ideias para brincar sem tela](.docs/references/mediacao.md), disponíveis até durante uma pausa.

**O acesso começa pelo profissional.** O PRO solicita uma licença, a administração analisa o pedido e a família entra por convite. Até cinco profissionais podem acompanhar a mesma criança. A participação de uma instituição depende dos vínculos e das permissões concedidas. Veja as [regras de acesso](.docs/engineering/architecture.md#fronteira-de-licença).

## Apresentações

No site, abra **Slides** e escolha [uma das quatro apresentações](.docs/product/apresentacoes.md). A família acompanha uma situação de lanche, a instituição conhece a turma Girassol e o psicólogo passa da observação à devolutiva. O roteiro geral apresenta a origem do projeto no UniFOA. Cada percurso tem sete slides e pode ser impresso. Consulte o [guia de exportação local](scripts/browser/README.md#apresentações-em-pdf).

## O que existe hoje

| Aplicação | Para que serve | Tecnologia |
| --- | --- | --- |
| [Kids](Apps/Kids/README.md) | Escolher jogos, personalizar o avatar, comunicar necessidades e explorar aventuras. | React Native · Expo |
| [Tutors](Apps/Tutors/README.md) | Consultar orientações, organizar a rotina e registrar momentos em um diário privado. | React Native · Expo |
| [PRO](Apps/Pro/README.md) | Planejar atividades, acompanhar atendimentos e compartilhar relatórios com a família. | React · Vite |
| [Institution](Apps/Institution/README.md) | Organizar equipes, turmas, espaços e reservas de escolas ou clínicas. | React · Vite |
| [Admin](Apps/Admin/README.md) | Gerenciar licenças, operação, auditoria e participação no piloto. | React · Vite |
| [Site](Apps/site/README.md) | Conhecer a trajetória do projeto e experimentar uma brincadeira de sílabas. | Next.js · exportação estática |
| [API](Apps/api/README.md) | Validar sessões, vínculos e permissões, sincronizar atividades e entregar eventos. | Node.js · Express · Socket.IO · SQLite |

## Primeiro uso local

Para conhecer os contratos da API, comece pelo **Sandbox do Swagger**. Ele cria perfis fictícios e um banco em memória. Você só precisa do Git, do Node.js e do npm. Os [fluxos de integração contínua](.github/workflows/candidate.yml) usam Node.js 22.23.5.

Na raiz do repositório, em Bash, execute os comandos abaixo.

```bash
npm --prefix Apps/api ci --include=dev
NODE_ENV=development npm --prefix Apps/api run sandbox
```

<details>
<summary>Comandos para Windows com PowerShell</summary>

```powershell
npm --prefix Apps/api ci --include=dev
$env:NODE_ENV = "development"
npm --prefix Apps/api run sandbox
```

</details>

1. Abra o [Swagger local](http://127.0.0.1:3011/api/docs/) e confirme que aparece **Sandbox · em memória**.
2. Escolha **Profissional 1**, clique em **Usar perfil** e execute `GET /api/v1/children`.
3. Crie um cadastro fictício com `POST /api/v1/children`. Troque para **Profissional 2** e confira como o vínculo muda o resultado da consulta.

**Zerar dados** restaura os cenários e encerra as sessões de todas as abas dessa instância. Use `Ctrl+C` para sair. O Sandbox expira em uma hora. Mantenha a porta privada. [Entenda o isolamento do Sandbox](.docs/api/api.md#swagger-descartável).

## Operações

Para trabalhar em uma interface, instale as dependências do pacote escolhido. Por exemplo, para abrir o site com a demonstração de sílabas, execute os dois comandos abaixo. A demonstração funciona sem a API.

```bash
npm --prefix Apps/site ci --include=dev
npm run site
```

Abra o endereço impresso pelo Next.js. Para os demais aplicativos, consulte o [mapa de pacotes](Apps/README.md) e a [configuração dos clientes](.docs/operations/operations.md#conexão-dos-clientes).

<details>
<summary><strong>API com banco persistente</strong> · desenvolvimento local</summary>

Use um clone de desenvolvimento isolado. Depois de instalar as dependências da API, confira o destino do banco antes de confirmar a inicialização.

```bash
npm run ops -- database init
npm run ops -- database init --confirm
npm run ops -- start api
```

Na porta padrão, confira a [saúde da API](http://127.0.0.1:3001/api/health) e o [Swagger da instalação](http://127.0.0.1:3001/api/docs/). **As gravações nessa interface persistem no banco local.** Veja [banco e recuperação](.docs/operations/operations.md#banco-local-e-recuperação).

</details>

<details>
<summary><strong>Comandos por aplicação</strong> · a partir da raiz</summary>

| Pacote | Comando |
| --- | --- |
| Kids | `npm run kids` |
| Tutors | `npm run tutors` |
| PRO | `npm run pro` |
| Institution | `npm run institution` |
| Admin | `npm run admin` |
| Site | `npm run site` |
| API | `npm run ops -- start api` |

O menu `npm run ops` também está disponível pelo [FalaAtipica.cmd](FalaAtipica.cmd) no Windows. Consulte o [guia de operação](.docs/operations/operations.md) e os [atalhos do T3](.docs/operations/operations.md#atalhos-no-t3).

</details>

## Docker

A instalação em um único host Linux usa Docker Engine 25 ou superior, BuildKit, Compose 2.20.2 ou superior e Caddy. Para conferir o ambiente e validar a configuração sem iniciar serviços, execute na raiz do projeto.

```bash
./fala doctor
./fala check
```

A instalação privada com `./fala install` cria recursos persistentes. Leia o [guia Docker](.docs/release/docker.md) antes de executá-la. O ensaio completo de imagens, volumes e restauração em contêiner ainda está pendente.

## Arquitetura e privacidade

Os aplicativos compartilham uma API modular. O servidor verifica as permissões de cada vínculo nas requisições HTTP e nos canais em tempo real. O Kids mantém uma fila local para sincronizar rodadas quando a conexão voltar. A família decide quais registros compartilhar.

| Preciso entender… | Onde começar |
| --- | --- |
| Organização do código e dependências | [Arquitetura](.docs/engineering/architecture.md) · [Mapa dos aplicativos](Apps/README.md) |
| Integração entre clientes e servidor | [Contrato HTTP v1](.docs/api/api.md) · [Eventos](.docs/api/events.md) · [Migração](.docs/api/migration.md) |
| Tratamento de dados e acesso | [Inventário de impacto](.docs/privacy/impacto.md) · [Auditoria](.docs/privacy/auditoria.md) · [Segundo fator](.docs/privacy/mfa.md) |
| Continuidade da operação | [Infraestrutura](deploy/README.md) · [Backup e restauração](.docs/operations/operations.md#backup-cifrado-e-ensaio-de-recuperação) · [Rollback](.docs/release/rollback.md) |
| Preparação de uma versão | [Scripts](scripts/README.md) · [Google Play](.docs/release/google-play.md) · [Critérios de produção](.docs/release/producao.md) |

## Pesquisa e origem

O FalaAtípica nasceu do trabalho de conclusão de curso de **Pedro Lucas Reis de Oliveira Sousa** no UniFOA. A [história do projeto](.docs/references/origem.md) reúne a trajetória acadêmica, as referências originais e a repercussão na imprensa.

O artigo [FalaAtípica: tecnologia assistiva para crianças com atraso de fala](https://doi.org/10.47385/tudoeciencia.2519.2025), de Pedro Lucas Reis de Oliveira Sousa e Venicio Siqueira Filho, descreve o protótipo e sua usabilidade. A eficácia clínica da versão atual ainda não foi demonstrada. Os acertos descrevem uma tarefa do jogo e não permitem diagnosticar ou medir a evolução da fala.

[Central de referências](.docs/references/README.md) · [Fonoaudiologia](.docs/references/fonoaudiologia.md) · [Avaliação dos jogos](.docs/references/evidencias.md) · [Decisões de produto](.docs/references/decisoes.md)

[Bibliografia comentada](.docs/references/bibliografia.md) · [BibTeX](.docs/references/bibliografia.bib) · [Jogos, fontes e testes](.docs/references/matriz.md) · [Histórico da metodologia](.docs/references/historico.md)

## Validação

As verificações leves abaixo conferem o repositório, os links locais e as fronteiras entre módulos sem gerar builds do Expo.

```bash
npm run check
npm run check:docs
npm run check:architecture
```

Para testar a API, execute `npm --prefix Apps/api test` em ambiente de teste com dados fictícios. Para outras mudanças, consulte os [testes por pacote](.docs/operations/operations.md#builds-e-validação) e o [roteiro da candidata completa](.docs/operations/operations.md#reproduzir-a-candidata-de-desenvolvimento).

## Contribuir

Comece pelas [instruções do repositório](AGENTS.md), pelo [padrão de engenharia](.docs/engineering/engineering.md) e pelo [guia para assistentes](.docs/engineering/agents.md). Confira a [retomada](.SPRINTS/context.md), o [quadro de etapas](.SPRINTS/README.md) e as [pendências](TODO.md). O [arquivo histórico](.old-archives/README.md) preserva versões anteriores.

<p align="center">
  <img src="Apps/Kids/src/assets/pictograms/gato.png" width="44" alt="">
  <img src="Apps/Kids/src/assets/pictograms/bola.png" width="44" alt="">
  <img src="Apps/Kids/src/assets/pictograms/livro.png" width="44" alt="">
  <img src="Apps/Kids/src/assets/pictograms/flor.png" width="44" alt="">
</p>
