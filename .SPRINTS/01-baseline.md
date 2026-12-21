# S01 · Diagnóstico reproduzível

[Quadro](README.md) · [Contexto](context.md) · [Próxima etapa](02-foundation.md) · [Guia relacionado](../.docs/operations/operations.md)

**Objetivo** — Reproduzir o MVP e capturar falhas antes de alterar comportamento.

**Depende de** — Clone isolado de uma revisão identificada.

**Skills sugeridas** — `planejamento-sprint`, `code-architecture-auditor`, `testar`. Conferir o [roteador](../.agents/SKILLS-ROUTER.json) e abrir apenas as pertinentes à tarefa.

## Por onde começar

Ler o [diagnóstico estático](context.md) e os cinco manifests. Anotar sistema operacional, versões, SHA e mudanças locais. Trabalhar em cópia de teste sem credenciais de serviços externos.

## Ordem de execução

- [x] **S01.1** · Confirmar caminhos e lockfiles com uma instalação limpa por pacote. Registrar a primeira divergência, sem corrigir dependências no meio da medição.
- [x] **S01.2** · Executar os scripts disponíveis de lint, tipos, testes e build. Marcar comandos ausentes, bloqueados e placeholders separadamente. Conferir os diretórios de saída.
- [x] **S01.3** · Abrir API, Pro, Kids, Tutors e site. Verificar health e o contrato Swagger gerado. Registrar telas em dispositivo pequeno e desktop sem enviar formulários.
- [x] **S01.4** · Usar uma família sintética. Concluir uma rodada, conferir o progresso no Tutors e o histórico no Pro. Repetir com rede interrompida. Reabrir as notas após salvar.
- [x] **S01.5** · Medir tempo até a primeira atividade, número de interações, erros e tamanho do build web. Criar casos de regressão reproduzíveis para as falhas identificadas.

## Aceite verificável

| Cenário | Resultado a demonstrar |
| --- | --- |
| Instalação do zero | Registrar resultado de cada pacote, comando, duração e versão. Uma falha reproduzida é um achado válido nesta etapa |
| Rodada e consulta | Apontar onde o resultado aparece, onde se perde e quando foi substituído por exemplo |
| Segunda execução | Repetir com o mesmo conjunto sintético e explicar diferenças. Identificar bloqueios antes de refatorar |

## Se houver falha

Preservar o primeiro erro com saída sanitizada. Isolar o pacote afetado e prosseguir nos demais. Não substituir um diagnóstico de falha por um resultado simulado.

**Revisão sugerida** — Desenvolvimento e operação. Entregar matriz de execução e roteiro de reprodução.

## Registro da execução

### 20/12/2026 · CONCLUÍDO · base 97417ca

Clone local descartável, Linux, Node 22.23.5 e npm 10.9.9, 2 CPUs, 7,8 GiB de RAM, 21 GiB livres no início. Git limpo. Codex coordenou os diagnósticos independentes de API, mobile e Pro com a skill `subagentes`. A skill `testar` orientou a repetição de falhas e a separação da evidência HTTP da interface.

#### API

Em `Apps/api` do clone original, `npm ci --no-fund --no-audit` instalou 152 pacotes em 3,05 s (0). `npm --prefix Apps/api test` falhou por definição (1). Sem scripts de lint, tipos ou build. Executar `node /caminho/absoluto/api-mvp.mjs` com [o script desta ficha](evidencias/api-mvp.mjs) a partir desse diretório. O script cria cópia temporária com família sintética e escuta somente em 127.0.0.1:18301. Encerrar e descartar o clone desfaz o ensaio.

Duas execuções pelo agente e uma revisão pelo coordenador terminaram com código 0, reproduzindo os defeitos abaixo. Os tempos dos dois ciclos POST Kids → GET Tutors → GET Pro foram 52/45 ms, 70/57 ms e 150/80 ms. São três requisições locais por ciclo, sem interação humana.

- Health e docs.json 200. OpenAPI 3.0.0 descreveu 7 dos 42 pares de método e caminho dos roteadores. Ausência de score resultou em 400.
- Sem login, repetir Palavras com 75 pontos gerou duas rodadas visíveis nos dois consumidores. A API desligada recusou conexão. Reiniciar preservou ambas e a nota criada por POST de sessão. A consulta de relatórios com `all` retornou um objeto individual vazio.
- Sem JSON de usuários, o POST devolveu 500 e persistiu uma terceira rodada. Truncar o histórico na cópia gerou leitura 200 com zero atividades. Após nova escrita restou uma. Na S05 exigir transação, chave idempotente, autorização e erro explícito de leitura.

#### Clientes web

Comandos em cada pacote com `npm ci --no-audit --no-fund`. A VPS herda `NODE_ENV=production`, que omite ferramentas de desenvolvimento. Nenhum dos dois pacotes declara teste automatizado.

| Pacote | Instalação | Lint e tipos | Build e artefato |
| --- | --- | --- | --- |
| Pro | 0 em 5,007 s. Após lint e build 127, repetir com `--include=dev` deu 0 em 20,850 s | `npm --prefix Apps/Pro run lint` 1 em 9,167 s, 136 erros e 5 avisos. Primeiro uso de any em ProfessionalTypeSelector.tsx linha 10 | `npm --prefix Apps/Pro run build` 2 em 33,911 s. 111 erros de TypeScript, primeiro em common/ProfessionalTypeSelector.tsx linha 31. Sem dist |
| Site | 0 em 36 s. Next instalou TypeScript ao executar lint e alterou manifest e lockfile só na cópia | `npm --prefix Apps/site run lint` 1 em 58 s por opções incompatíveis do ESLint. `node_modules/.bin/tsc --noEmit` 0 em 16 s | `npm --prefix Apps/site run build` 1 em 62 s. Next corrigiu entradas SWC no lock e falhou na pré-renderização de /usabilidade/analise por acesso antes da inicialização. `npm --prefix Apps/site run verify-build` 1, sem out |

Pro em Vite 7.1.3, 127.0.0.1:18304, Chromium em 320×740 e 1440×900. Bloquear conexões externas ao Vite, abrir /login e acessar /sessions/synthetic-01/notes diretamente. Preencher uma nota, adicionar e salvar. O alerta indicou sucesso sem qualquer escrita HTTP. Ao reabrir, a nota sumiu nos dois tamanhos. Até adicionar, 1,796 e 1,356 s com automação. A primeira carga excedeu 8 s e foi repetida com limite de 45 s. Em /reports, a falha da consulta /api/pro/reports/all exibiu um exemplo. Para a S09 exigir confirmação após recarga e erro quando a consulta falhar.

Site em `next dev -H 127.0.0.1 -p 18305` com NODE_ENV=development. Chromium headless recebeu 200 na home e em /aplicacoes/ nas duas larguras, sem envio de formulários nem rolagem horizontal. Em 320 px o cabeçalho encobriu o início do título. A prévia T3 abriu, mas não forneceu quadros em duas tentativas. Capturas de desenvolvimento com Playwright, sem validação humana.

| Tela | 320 × 740 | 1440 × 900 |
| --- | --- | --- |
| Nota fictícia | [Pro pequeno](evidencias/mvp/notes-320.png) | [Pro desktop](evidencias/mvp/notes-1440.png) |
| Início | [Site pequeno](evidencias/mvp/site-320.png) | [Site desktop](evidencias/mvp/site-1440.png) |

#### Expo web

| Tela | 360 × 800 | 1366 × 800 |
| --- | --- | --- |
| Igual ou Diferente | [Kids pequeno](evidencias/mvp/Kids-360-game.png) | [Kids desktop](evidencias/mvp/Kids-1366-game.png) |
| Entrada | [Tutors pequeno](evidencias/mvp/Tutors-360-home.png) | [Tutors desktop](evidencias/mvp/Tutors-1366-home.png) |

Sem scripts de lint, teste ou build. Com `npm ci --no-audit --no-fund`, Kids (35,114 s) e Tutors (51,603 s) instalaram com código 0 e tsc ausente (127). `node_modules/.bin/expo export --platform web --max-workers 1` terminou com 0 em ambos. Em dist, Kids 15.765.788 bytes em 111,261 s e Tutors 3.044.785 bytes em 43,318 s. Em Kids, reinstalar com `--include=dev` levou 38,697 s (0), mas `node_modules/.bin/tsc --noEmit` estourou a pilha em checkExpressionWorker (1).

Servir dist em loopback, bloquear API e sockets no Chromium e usar o primeiro perfil de demonstração de cada pacote. Cinco ações até o jogo (entrar, dois campos, confirmar e escolher), 6,581–6,750 s com automação. Em 360 px a tela do jogo ocupou 365 px. Responder Igual dez vezes deu 6/10 nesta execução, sem envio de progresso, sem dados em localStorage, sessionStorage ou IndexedDB. Reabrir retornou à entrada. Em Tutors, abrir Progresso após o login mostrou percentuais mesmo com duas consultas bloqueadas por janela. Os exemplos não demonstram o recebimento da rodada. A continuidade entre os três clientes falhou. Comparar com o ensaio HTTP acima.

Tutors com `--include=dev` instalou em 26,352 s (0). Tipos falharam em 5,929 s (2, cinco erros), primeiro acesso a apiBaseUrl inexistente em ChildProfileScreen.tsx linha 67.

Na repetição, simular apenas health online e interromper o POST. As telas mostraram 6/10 (60%), mas o corpo enviado contou nove respostas (6+3 ou 5+4). O temporizador chama finishGame com o estado anterior à última resposta. Exigir na S07 que o total enviado coincida com a tela e sobreviva ao reinício sem rede.

**CONCLUÍDO** o diagnóstico técnico. A jornada integrada do MVP falhou e fica como regressão para S05 e S07–09. Sem evidência de dispositivo físico, aprovação humana ou build instalável.
