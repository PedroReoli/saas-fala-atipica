# S01 · Diagnóstico reproduzível

[Quadro](README.md) · [Contexto](context.md) · [Próxima etapa](02-foundation.md) · [Guia relacionado](../.docs/operations.md)

**Objetivo** — Reproduzir o MVP e capturar falhas antes de alterar comportamento.

**Depende de** — Clone isolado de uma revisão identificada.

**Skills sugeridas** — `planejamento-sprint`, `code-architecture-auditor`, `testar`. Conferir o [roteador](../.agents/SKILLS-ROUTER.json) e abrir apenas as pertinentes à tarefa.

## Por onde começar

Ler o [diagnóstico estático](context.md) e os cinco manifests. Anotar sistema operacional, versões, SHA e mudanças locais. Trabalhar em cópia de teste sem credenciais de serviços externos.

## Ordem de execução

- [ ] **S01.1** · Confirmar caminhos e lockfiles com uma instalação limpa por pacote. Registrar a primeira divergência, sem corrigir dependências no meio da medição.
- [ ] **S01.2** · Executar os scripts disponíveis de lint, tipos, testes e build. Marcar comandos ausentes, bloqueados e placeholders separadamente. Conferir os diretórios de saída.
- [ ] **S01.3** · Abrir API, Pro, Kids, Tutors e site. Verificar health e o contrato Swagger gerado. Registrar telas em dispositivo pequeno e desktop sem enviar formulários.
- [ ] **S01.4** · Usar uma família sintética. Concluir uma rodada, conferir o progresso no Tutors e o histórico no Pro. Repetir com rede interrompida. Reabrir as notas após salvar.
- [ ] **S01.5** · Medir tempo até a primeira atividade, número de interações, erros e tamanho do build web. Criar casos de regressão reproduzíveis para as falhas identificadas.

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

### 20/12/2026 · EM EXECUÇÃO · base 97417ca

Clone local descartável, Linux, Node 22.23.5 e npm 10.9.9, 2 CPUs, 7,8 GiB de RAM, 21 GiB livres no início. Git limpo. Codex coordenou os diagnósticos independentes de API, mobile e Pro com a skill `subagentes`. A skill `testar` orientou a repetição de falhas e a separação da evidência HTTP da interface.

#### API

Em `Apps/api` do clone original, `npm ci --no-fund --no-audit` instalou 152 pacotes em 3,05 s (0). `npm test` falhou por definição (1). Sem scripts de lint, tipos ou build. Executar `node /caminho/absoluto/api-mvp.mjs` com [o script desta ficha](evidencias/api-mvp.mjs) a partir desse diretório. O script cria cópia temporária com família sintética e escuta somente em 127.0.0.1:18301. Encerrar e descartar o clone desfaz o ensaio.

Duas execuções pelo agente e uma revisão pelo coordenador terminaram com código 0, reproduzindo os defeitos abaixo. Os tempos dos dois ciclos POST Kids → GET Tutors → GET Pro foram 52/45 ms, 70/57 ms e 150/80 ms. São três requisições locais por ciclo, sem interação humana.

- Health e docs.json 200. OpenAPI 3.0.0 descreveu 7 dos 42 pares de método e caminho dos roteadores. Ausência de score resultou em 400.
- Sem login, repetir Palavras com 75 pontos gerou duas rodadas visíveis nos dois consumidores. A API desligada recusou conexão. Reiniciar preservou ambas e a nota criada por POST de sessão. A consulta de relatórios com `all` retornou um objeto individual vazio.
- Sem JSON de usuários, o POST devolveu 500 e persistiu uma terceira rodada. Truncar o histórico na cópia gerou leitura 200 com zero atividades. Após nova escrita restou uma. Na S05 exigir transação, chave idempotente, autorização e erro explícito de leitura.
