# Retomada · do MVP ao produto

[Quadro das 12 etapas](README.md) · [S01](01-baseline.md) · [Guia de operação](../.docs/operations.md)

## Checkpoint de 20/12/2026

**S12 EM VALIDAÇÃO. Lançamento BLOQUEADO.** A revisão técnica e143462 na branch codex/fala-atipica-product parte de main 97417ca. O registro de homologação vem em seguida. Confirmar a ponta com `git log -1 --oneline` e `git status -sb`. O push por SSH funcionou após 403 por HTTPS. O repositório é público. A autorização cobriu commits de desenvolvimento, testes isolados e este relatório. Nenhum deploy, acesso a dados reais ou alteração de infraestrutura.

Última atividade — [homologação local](12-release.md) e [decisão de adiar os seis pacotes](../.docs/release.md). Os 148 testes Node passaram. A [auditoria](evidencias/release/auditoria.json) bloqueia Kids e Tutors. Próxima tarefa técnica — validar uma atualização compatível da cadeia Expo e Metro. As pendências de aceite humano, de ambiente e de lançamento estão no [TODO](../TODO.md). Não repetir o diagnóstico do MVP para iniciar essa revisão.

Na VPS a porta 3001 pertence a outro serviço e NODE_ENV vem como production. Usar loopback e dependências de desenvolvimento explícitas. Para reproduzir, seguir o [roteiro do clone](../.docs/operations.md#reproduzir-a-candidata-de-desenvolvimento). Os pacotes de desenvolvimento em artifacts são locais e os resultados sanitizados ficam no Git.

## Leitura histórica de 20/12/2026

O ponto de partida foi `main` em `02d2850`, de 26/08/2026. Essa revisão alterou três documentos. A revisão `5706f52` tocou um log e um lockfile. A última mudança encontrada no código principal dos apps foi `f88c8b0`, em 10/11/2025, durante a organização em `Apps/`.

**Nesta rodada** foram preparados o planejamento, os guias consolidados, o acervo histórico e o catálogo local de agentes. Não houve implementação dos produtos, criação de banco, execução de builds, publicação de aplicativos ou alteração da VPS. O trabalho seguinte começa com a reprodução do estado atual. As mudanças locais preexistentes não são evidência de código publicado.

**Direção solicitada** — preservar a ideia e a paleta. Refazer as experiências em torno de tarefas simples, com operação acessível ao Maia pelo CMD. Priorizar a jornada criança → família → profissional e acrescentar Institution com acesso agregado.

## O que sabemos e o que falta medir

A revisão estática anterior estimou **40% de aderência ao ReoliCode v0.1** e **20% de prontidão para produção**. São impressões históricas sem pontuação auditável. As porcentagens divulgadas no MVP divergiam entre o README, o TODO e o site. Não usar essas estimativas como base de aceite ou publicidade.

| Área | Achado verificável na revisão inicial | Próxima prova |
| --- | --- | --- |
| Kids | [Quatro jogos](../.old-archives/mvp/kids-4e961bf/screens/DashboardScreen.tsx), [gravação local incompleta](../.old-archives/mvp/kids-4e961bf/services/progressService.ts) e ausência de áudio versionado nos formatos verificados | Completar partida, reiniciar offline e sincronizar uma vez |
| Tutors | [Consulta e dados de exemplo](../.old-archives/mvp/tutors-706ff81/screens/ProgressScreen.tsx) no mesmo fluxo | Trocar criança, interromper rede e verificar isolamento |
| Pro | [Salvar nota](../.old-archives/mvp/pro-4fc0043/pages/SessionNotesPage.tsx) exibe alerta e navega. [Relatórios](../.old-archives/mvp/pro-4fc0043/pages/ReportsPage.tsx) têm fallback de exemplo | Reabrir nota e validar lista sem exemplos |
| API | [Identidade simulada](../.old-archives/mvp/api-25f3814/routes/auth.js), [arquivos JSON](../.old-archives/mvp/api-25f3814/services/jsonService.js) e [eventos gerais](../.old-archives/mvp/api-25f3814/routes/kids.js) | Testar acesso por vínculo, concorrência, reconexão e contrato |
| Institution | Existe [visão funcional](../.old-archives/mvp/docs/%5BINSTITUCIONAL%5D-VisaoGeral.md). Não há pacote funcional | Aprovar escopo e testar duas instituições |
| Site | [Módulos na home](../.old-archives/mvp/site-1b1dec6/src/components/organisms/EcosystemSection.tsx) e [aplicações](../Apps/site/src/app/aplicacoes/page.tsx) duplicam percentuais | Revisar as alegações e testar tarefas reais |
| Operação | [Scripts de raiz](../package.json) e lockfiles por pacote. Sem menu unificado nem suíte de regressão estabelecida | Instalar em clone limpo e guardar resultados por pacote |

## Inventário de modularização

A leitura inicial contou 215 arquivos de JS, TS e Python, incluindo variantes JSX, TSX e MJS, excluindo declarações env.d.ts. Foram 41.829 linhas nesse recorte. A tabela é fixa na revisão inicial, antes da inclusão das skills. O tamanho aciona revisão. A extração deve proteger contratos e respeitar responsabilidades reais.

| Arquivo | Linhas | Primeira fronteira a investigar |
| --- | ---: | --- |
| [mocapService.ts](../.old-archives/mvp/tutors-706ff81/services/mocapService.ts) | 1.379 | Dados demonstrativos e integrações |
| [PalavrasGameScreen.tsx](../.old-archives/mvp/kids-4e961bf/screens/PalavrasGameScreen.tsx) | 1.070 | Regra da rodada, efeitos, sincronização e apresentação |
| [pro.js](../.old-archives/mvp/api-25f3814/routes/pro.js) | 1.068 | Pacientes, agenda, relatórios e parcerias |
| [PatientDetailsPage.tsx](../.old-archives/mvp/pro-4fc0043/pages/PatientDetailsPage.tsx) | 941 | Visão geral e histórico por responsabilidade |
| [ProgressScreen.tsx](../.old-archives/mvp/tutors-706ff81/screens/ProgressScreen.tsx) | 874 | Troca de criança, carregamento e indicadores |
| [analise-usabilidade.py](../auto/Usabilidade/analise-usabilidade.py) | 831 | Leitura de dados, cálculo e relatório |
| [AgendaScreen.tsx](../.old-archives/mvp/tutors-706ff81/screens/AgendaScreen.tsx) | 806 | Datas, confirmação e calendário |
| [ReportsPage.tsx](../.old-archives/mvp/pro-4fc0043/pages/ReportsPage.tsx) | 798 | Contrato de consulta, estado e exemplos |

## Roteiro original anterior à S01

1. Conferir `git status --short --branch` e `git log -3 --oneline`. No Windows havia uma alteração local de integração Trello em `package.json`. Não depender dela no clone da VPS.
2. Ler [AGENTS.md](../AGENTS.md), [S01](01-baseline.md) e [operação local](../.docs/operations.md). Reproduzir o MVP sem dados pessoais e sem iniciar formulários externos.
3. Registrar a matriz dos cinco pacotes e o primeiro defeito reproduzido na ficha S01. Se encontrar dados privados, interromper a divulgação do material afetado e registrar apenas localização e impacto.
4. Nas etapas S02 e S03 revisar o que já foi adiantado, incluindo os artefatos antigos rastreados em `site/` e `Apps/Apps/logs/`, as regras divergentes e os guias de operação.

**Condição para avançar** — cada verificação inicial tem resultado ou impedimento identificado. A falha do MVP pode ser uma boa evidência de diagnóstico e continua sendo uma pendência de implementação.
