# ReoliCode v0.1 · revisão de 21/12/2026

[Documentação](../README.md) / [Engenharia e arquitetura](README.md)

[Engenharia](engineering.md) · [Arquitetura real](architecture.md) · [Registro de execução](../../.SPRINTS/02-foundation.md)

**Aderência parcial.** Na base 5832b34, 124 módulos e 221 dependências locais passaram pela verificação estrutural. A API passa pelos testes selecionados de isolamento, sessão e recuperação. A fila offline, o provisionamento de produção e a validação humana continuam em aberto. Após as mudanças de licenciamento e do site, o [inventário atualizado](../../.SPRINTS/evidencias/licencas/arquitetura.json) registrou 130 módulos e 234 dependências sem erros estruturais. Com plano, continuidade, privacidade e faturamento, o [novo inventário](../../.SPRINTS/evidencias/equipe/arquitetura.json) registrou 149 módulos e 284 dependências sem erros estruturais. A candidata passou a executar o verificador e seus testes antes dos builds.

Em 21/12, o [inventário local](../../.SPRINTS/evidencias/local/arquitetura.json) identificou 221 módulos e 459 dependências. O [registro local](../../.SPRINTS/evidencias/local/execucao.txt) delimita os cenários executados e os controles ainda não validados no destino.

## Como reproduzir

Na raiz do clone Linux com Node 22.23.5, Git e dependências instaladas pelos lockfiles de site e API, execute os comandos abaixo. A verificação utiliza o TypeScript já declarado pelo site. A API usa bases sintéticas.

```bash
git rev-parse HEAD
git status --short
node --test scripts/checks/check-reolicode.test.mjs
node scripts/checks/check-reolicode.mjs
(cd Apps/api && NODE_ENV=test node --test test/{contract,logging,identity,institution,recovery,privacy}.test.js)
node scripts/checks/check-docs.mjs
```

O [verificador](../../scripts/checks/check-reolicode.mjs) lê arquivos presentes no Git e novos arquivos locais visíveis ao Git. Reporta módulos ausentes, ciclos, referências locais de código sem destino e acesso entre pacotes fora de Pro e Institution para shared/web. Admin pode consumir o mesmo contrato web. Falhas estruturais retornam código 1. A lista de 750 linhas ou mais pede revisão manual.

- A leitura sintática cobre imports e reexports estáticos, require e import dinâmico com texto literal em JS e TS, inclusive referências de tipos declaradas nos imports. Considera caminhos relativos, o alias @/ e índices de diretório. Exclui testes, pastas scripts, configurações *.config.* e declarações .d.ts do grafo.
- O grafo conta uma aresta por par de arquivos. O parser não reproduz a escolha de variantes pelo Metro, não interpreta caminhos calculados, pacotes externos, aliases arbitrários ou dependências por HTTP. Direção de dependências internas, semântica, permissões e coesão exigem inspeção ou testes próprios.
- O inventário de tamanho inclui código de Apps, scripts, deploy, auto, .SPRINTS e raiz nas extensões declaradas no script. Exclui catálogos JSON, lockfiles, ferramentas dos agentes e o acervo histórico. Os [testes do verificador](../../scripts/checks/check-reolicode.test.mjs) cobrem o índice público, uma dependência de volta ao consumidor, ciclo, alias, carga dinâmica, destino ausente e o limiar com e sem quebra final.

## Responsabilidades verificadas

| Unidade | Módulos atuais | Decisão observada |
| --- | ---: | --- |
| API | 34 | [Composição Express](../../Apps/api/server.js), autorização HTTP e SQLite no servidor. Um processo escritor |
| Kids | 45 | [Jogos](../../Apps/Kids/src/games) e [fila de tentativas](../../Apps/Kids/src/sync) com destino por identidade e criança |
| Tutors | 25 | [Família](../../Apps/Tutors/src/family) lê dados confirmados, acompanha e controla vínculos |
| Pro | 25 | [Atendimento](../../Apps/Pro/src/clinical) organiza agenda, notas e relatórios por profissional |
| Institution | 11 | [Gestão](../../Apps/Institution/src/management/Management.tsx) e matrícula vinculadas à organização |
| Admin | 13 | [Cliente próprio](../../Apps/Admin/src/model.ts) com sessão administrativa separada |
| Site | 21 | [Composição pública](../../Apps/site/src/app) exportada estaticamente |
| shared | 5 | [Componentes e transporte web](../../Apps/shared/web) usados por Pro e Institution. Admin reutiliza rótulos de suporte |

## Matriz de evidências e limites

| Regra | Evidência e avaliação |
| --- | --- |
| ARC-01 | Nenhum fonte de Apps alcançou 750 linhas. Uma exceção isolada em auto consta abaixo. [Reports](../../Apps/Pro/src/clinical/Reports.tsx) combina apresentação e edição. Revisar essa fronteira se o fluxo ganhar novos estados |
| ARC-02 | O grafo não encontrou ciclos nem imports proibidos entre pacotes. Admin, Pro e Institution consumiram shared. Internals dentro de cada pacote continuam sujeitos a revisão |
| ARC-03 | [HTTP](../../Apps/api/src/core/http.js) recebe instaladores de rotas. O monólito preserva transações locais. [Clinical](../../Apps/api/src/care/clinical.js) ainda reúne SQL e decisões de negócio. Extrair regras reutilizadas se aparecer outro consumidor |
| ARC-04 | [Cliente clínico](../../Apps/Pro/src/clinical/client.ts) separa transporte. [Patient](../../Apps/Pro/src/clinical/Patient.tsx) coordena tela e ignora respostas antigas. [Eventos](../../Apps/api/src/core/events.js) dependem do vínculo no servidor |
| QUA-01 | strict declarado nos seis clientes TypeScript. API em JS com schemas Zod. A anotação genérica de [transport](../../Apps/shared/web/http.ts) exige validação na ponta, como a de consultas em Patient |
| QUA-02 | [Contrato](../../Apps/api/test/contract.test.js) compara OpenAPI e rotas. [Identidade](../../Apps/api/test/identity.test.js) testa integridade, concorrência e recuperação. [Compatibilidade](../api/compatibilidade.md) mantém restrições de ordem de atualização |
| QUA-03 | 20 testes focados da base e 3 do verificador passaram. [Execução anterior](../../.SPRINTS/evidencias/prontidao/execucao.txt) registra builds e jornadas de outra revisão. Repetir a candidata após as mudanças |
| SEC-01 | [Sessões](../../Apps/api/src/core/identity.js) opacas por usuário, [JWT e MFA administrativos](../../Apps/api/src/core/admin-auth.js), [privacidade](../../Apps/api/test/privacy.test.js) e controle de vínculos. A fila web usa Web Crypto. A retenção ainda depende de decisão. Sem certificação ASVS, SSDF ou LGPD |
| SEC-02 | [Teste institucional](../../Apps/api/test/institution.test.js) separa organizações e cobre aceite, matrícula e revogação. White label fora do escopo. A cobertura não demonstra isolamento de qualquer futuro export ou job |
| OPS-01 | HTTP compartilhado aborta em 12 s e distingue conflitos e falhas de rede. Patient trata erros de consulta e propaga falhas após escritas. O [ensaio do PRO](../../scripts/browser/pro.cjs) simula 503 e testa a nova tentativa |
| OPS-02 | [Middleware](../../Apps/api/src/middleware/loggerMiddleware.js) registra rota parametrizada, status, correlação e duração. [Teste](../../Apps/api/test/logging.test.js) verifica minimização. [Auditoria](../privacy/auditoria.md) e [monitor](../operations/monitor.md) dependem de operação externa |
| OPS-03 | O [ensaio de concorrência](../../scripts/checks/check-concurrency.cjs) possui medição histórica de p95. Falta uma linha de base com carga e infraestrutura equivalentes à implantação. Sem inferência de capacidade horizontal |
| 50 · UI | [Evidências anteriores](../../.SPRINTS/evidencias/prontidao) de telas estreitas e testes web. Reavaliar fluxos novos, navegação assistiva e aparelhos reais com perfis de uso representativos |
| WFL-01 | [Instruções](../../AGENTS.md), ficha da etapa e validação local. Revisão independente e autorização de publicação permanecem separadas |
| WFL-02 | Amostra de seis commits até 5832b34 usa tipo, escopo e descrição em português. O histórico não comprova revisão de cada alteração ou proteção remota da branch |
| WFL-03 | [Pipeline](../../.github/workflows/candidate.yml) instala lockfiles e testa a candidata. [Recuperação](../../Apps/api/test/recovery.test.js) em cópia sintética. CI remota, rollback no destino e verificação após publicação pendentes |
| DOC-01 e DOC-02 | [Entrada](../../README.md), [contratos](../README.md), [regras e versão](engineering.md), [comandos](../operations/operations.md), [tarefas](../../TODO.md) e [fichas](../../.SPRINTS/README.md) têm funções distintas. Não foi consultado o Hub AI privado |

## Exceções e riscos para decisão

Responsáveis abaixo são papéis propostos. Pedro valida a atribuição e as decisões. Nenhuma exceção de segurança foi aprovada.

- **SEC-01 · alto antes do uso real.** A [fila web](../../Apps/Kids/src/sync/storage.ts) persiste tentativas para reenvio offline. A [variante nativa](../../Apps/Kids/src/sync/storage.native.ts) protege novas gravações. O [cofre web](../product/avatar.md#rodadas-offline-na-web) cifra novos valores e mantém identificadores das chaves legíveis. Registros anteriores em JSON ficam legíveis até a confirmação. Engenharia mobile e privacidade devem definir retenção, migração segura das pendências e política para dispositivos compartilhados antes de liberar o uso.
- **ARC-01 · manutenção.** [Automação de usabilidade](../../auto/Usabilidade/analise-usabilidade.py), 831 linhas. Leitura HTML, cálculo SUS, gráficos e exportação Excel mudam por razões diferentes. Mantida congelada fora do produto para preservar o relatório histórico. Manutenção deve extrair essas responsabilidades antes da retomada e comparar planilhas com amostra sintética. Os outros sete arquivos extensos da linha de base deixaram o código ativo.
- **OPS-02, OPS-03 e WFL-03 · alto para operação.** Instância única e banco local simplificam consistência. A perda do host exige [restauração](../operations/backup.md) independente. Operações deve comprovar cópia externa, alerta entregue e tempos de perda e retomada aceitáveis antes da implantação e rever a arquitetura ao exigir múltiplos escritores.
