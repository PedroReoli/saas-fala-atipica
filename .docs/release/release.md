# FalaAtípica · relatório de prontidão

[Documentação](../README.md) / [Infraestrutura e versões](README.md)

<details>
<summary>Nesta página</summary>

- [Notas de versão e decisão por pacote](#notas-de-versão-e-decisão-por-pacote)
- [Evidências da candidata](#evidências-da-candidata)
- [Dependências e integridade](#dependências-e-integridade)
- [Recuperação e interrupção](#recuperação-e-interrupção)
- [Aderência ao ReoliCode v0.1](#aderência-ao-reolicode-v01)
- [Checklist de lançamento em ordem](#checklist-de-lançamento-em-ordem)

</details>

**Histórico da primeira avaliação.** Consulte a [revisão com sete pacotes](../admin/expansao.md) e a [ficha atual da S12](../../.SPRINTS/12-release.md). Os números e bloqueios abaixo correspondem à revisão e143462.

**20/12/2026 · Adiar o lançamento dos seis pacotes.** A revisão técnica [e143462](https://github.com/PedroReoli/saas-fala-atipica/commit/e143462c34a7f2c1895781916213a3494ec57dec) destina-se à avaliação em desenvolvimento isolado com perfis fictícios. Não usar dados de pacientes. Não houve deploy, migração de produção ou distribuição em loja.

A [branch de desenvolvimento](https://github.com/PedroReoli/saas-fala-atipica/tree/codex/fala-atipica-product) partiu de 97417ca. O [histórico até a candidata](../../.SPRINTS/evidencias/release/commits.txt) lista os 51 commits enviados nesse intervalo. Os documentos de fechamento vêm depois da revisão congelada. Consulte o [quadro](../../.SPRINTS/README.md) para recuperar a execução de cada etapa e o [guia do Maia](../operations/operations.md) para reproduzi-la.

## Notas de versão e decisão por pacote

A [arquitetura](../engineering/architecture.md) mantém uma API Express com SQLite local, quatro clientes autenticados e um site estático. A autenticação usa senha com scrypt, sessão revogável de oito horas e autorização por recurso. Os eventos de atividade só avisam de mudanças confirmadas. Cada cliente consulta os dados com suas próprias permissões.

| Pacote | Entrega verificada em ambiente local | O que impede liberar e quem deve resolver |
| --- | --- | --- |
| API | 39 operações v1, Swagger, seis migrações, transações, auditoria, controle de versão e cópia restaurável | Engenharia e operação precisam escolher o banco de produção, revisar identidade, recuperação, criptografia e retenção, validar carga e ensaiar a troca de versão com dados sintéticos |
| Kids | Igual ou Diferente, Cena Certa, Adivinha, Palavras, Memória Auditiva e Monte a Frase. Fila por perfil, pausa, alternativa visual, voz e conquistas | Mobile e produto precisam validar voz offline, direitos de mídia, proteção de dados locais e controle de adulto. Fechar durante o desafio perde a partida em curso |
| Tutors | Atividade diária e semanal, agenda, orientações, conquistas, relatórios liberados e mensagens. Rascunho por contato sobrevive à falha de atualização enquanto a tela da criança continua montada | Mobile e famílias precisam avaliar troca de perfil, leitura de históricos parciais e acessibilidade em aparelho. Encerrar a sessão descarta rascunhos |
| Pro | Busca e cadastro, agenda, atendimento, notas privadas versionadas, correção e liberação de resumo para uma pessoa | Profissionais e privacidade precisam revisar permissões, validade documental, retenção e tratamento de perfis sem responsável. Exportação, parcerias e transferência permanecem indisponíveis |
| Institution | Equipe, grupos, turmas, prévia, matrícula e revogação. Separação de organizações testada | Coordenação e privacidade precisam aprovar critérios de agregação. Por padrão o relatório é suprimido. O ensaio usa apenas faixas mensais sintéticas fechadas, sem exportação nem filtros combináveis |
| Site | Quatro páginas de apresentação e cinco avisos em endereços anteriores, página 404, imagens de demonstração e contato por e-mail | Produto e comunicação precisam confirmar caixa de atendimento, direitos de imagem, conteúdo, domínio HTTPS e indexação. Não houve envio de e-mail. A exportação local usa noindex |

A [matriz de migração](../api/migration.md) registra as 42 operações do MVP. As rotas anteriores deixaram de ser montadas. Uma atualização isolada da API pode interromper clientes antigos. Falta ensaiar a atualização dos aplicativos instalados e a convivência de versões antes de definir uma janela de transição.

## Evidências da candidata

No clone limpo em Linux com Node 22.23.5, npm 10.9.9 e Chromium, passaram [148 testes Node](../../.SPRINTS/evidencias/release/testes.json), sem falhas nem casos ignorados. Foram 27 do repositório, 50 da API, 33 do Kids, 16 do Tutors, 15 do Pro, quatro do site e três do Institution. O TypeScript passou nos cinco clientes e o ESLint nos três projetos web que possuem script de lint. A API usa JavaScript. As jornadas do navegador são adicionais à contagem.

A [execução](../../.SPRINTS/evidencias/release/execucao.txt) terminou com saída 0. O [manifesto completo](../../.SPRINTS/evidencias/release/candidate.json) identifica cada pasta local e o [comparativo](../../.SPRINTS/evidencias/release/comparacao.json) registra os hashes das repetições. As saídas Expo são web. Nenhum APK, AAB ou pacote iOS foi gerado.

| Pacote | Versão | Destino dev | Bytes | SHA-256 no clone, prefixo | Igual no segundo diretório |
| --- | --- | --- | ---: | --- | --- |
| api | 2.0.0 | server | 134295 | c239b907144984f9 | Sim |
| Pro | 0.0.0 | web | 2553641 | 85e505022b627f43 | Sim |
| Institution | 0.1.0 | web | 375570 | 305936b08eb82446 | Sim |
| site | 0.1.0 | web | 1998093 | a1dd23636dc1f1cd | Não |
| Kids | 1.0.0 | web | 15874659 | da392152f2459ed0 | Sim |
| Tutors | 1.0.0 | web | 3040287 | 7ec942188aed0224 | Sim |

Cinco pacotes produziram o mesmo SHA-256 em dois diretórios. No site, a comparação dos arquivos JavaScript mostrou identificadores de módulo diferentes e os nomes dos arquivos mudaram. Uma terceira exportação no mesmo diretório repetiu o hash local. Fixar o caminho de compilação e conferir o manifesto antes de promover uma saída. A integridade aqui é verificável por hash, sem armazenamento imutável ou assinatura.

- O [roteiro integrado](../../scripts/browser/journey.cjs) opera três interfaces. O Kids termina uma partida e o Tutors atualiza pelo Socket.IO. A família escreve uma mensagem, o Pro consulta a atividade e lê o texto. Expirar a sessão retira os dados da tela familiar.
- O [roteiro Kids](../../scripts/browser/kids.cjs) interrompe o primeiro envio, troca de conta pela interface e perde a resposta do segundo envio após o commit. O terceiro mantém o identificador e deixa uma linha no banco. O [Tutors](../../scripts/browser/tutors.cjs) recebe uma resposta tardia depois da troca de criança.
- O [Pro](../../scripts/browser/pro.cjs) recebe um erro 500 provocado no banco. O texto permanece no editor com zero gravações. Após nova tentativa e login, a versão persistida reaparece. A família recebe apenas o resumo autorizado. O teste também cobre a saída do destinatário e o bloqueio da saída do último profissional sem outro adulto.
- O [Institution](../../scripts/browser/institution.cjs) testa autorização familiar, saída e duas organizações. Os testes de API cobrem aceite concorrente, conflito de notas, isolamento, revogação, horários liberados, precisão temporal e auditoria.
- O [protótipo](../../scripts/browser/design.cjs) exercita quatro perfis em seis estados e três larguras. O axe verifica as 24 combinações em 320 px e três telas da jornada integrada. O [site](../../scripts/browser/site.cjs) percorre nove rotas em quatro larguras. Ver [captura estreita](../../.SPRINTS/evidencias/site/inicio-320.png) e [ampla](../../.SPRINTS/evidencias/site/inicio-1440.png) da S11. Ainda faltam leitores de tela, outros navegadores e avaliação observada com os públicos.

## Dependências e integridade

A [auditoria npm](../../.SPRINTS/evidencias/release/auditoria.json) com dependências de desenvolvimento encontrou zero alertas na API, Pro, Institution, site e ferramentas de navegador. Kids e Tutors apresentam, **cada um**, 22 moderados, dois altos e nenhum crítico. Os dois altos atingem image-size e tar na cadeia de ferramentas Expo. Os totais por árvore incluem dependências compartilhadas. A equipe mobile deve atualizar a cadeia Metro/Expo compatível e repetir a auditoria, a compilação e a leitura de imagens. Atribuir uma versão principal incompatível por override pode quebrar o processamento de imagens por caminho.

O [workflow](../../.github/workflows/candidate.yml) roda por solicitação manual ou pull request, sem etapa de publicação. A verificação local da candidata separa testes e empacotamento da auditoria. A política da CI reprova as duas árvores Expo. O runner remoto não foi executado. A conferência de conteúdo rejeita padrões conhecidos de credenciais, arquivos privados, links e alterações de hash. Não comprova ausência de todo segredo nem substitui assinatura de distribuição. Rever também os objetos históricos da [S02](../../.SPRINTS/02-foundation.md).

## Recuperação e interrupção

No ensaio local, uma migração posterior falhou após mudanças de estrutura e dados. A transação preservou ambas as rodadas na origem. A restauração em arquivo separado invalidou três sessões e dois convites pendentes. A cópia recuperou a primeira rodada e perdeu a que ocorreu após o backup. O [teste de recuperação](../../Apps/api/test/recovery.test.js) mediu 181 ms entre a parada e o retorno de health, e 1.283 ms da parada até login e leitura de controle. Essa amostra não estabelece um prazo de recuperação ou uma perda aceitável. A operação deve definir os dois limites.

O [monitor](../operations/monitor.md) levou uma falha 503 ao terminal do operador e confirmou o retorno a 200. Acompanhar latência, 5xx, escritas recusadas e falhas de envio. Interromper o ensaio diante de exposição entre contas, sucesso sem gravação, duplicação, hash divergente, falha de health ou restauração inconsistente. Preservar origem, fila, cópia e evidências sem conteúdo clínico.

1. Operação suspende novos acessos ao ambiente de ensaio e registra versão, horário UTC, etapa e alcance. Segurança e privacidade avaliam qualquer possível exposição.
2. Engenharia identifica a última versão compatível com o esquema e a testa em destino isolado. Se necessário, recuperar a cópia pelo menu 10, conferir integridade e reconciliar as escritas posteriores antes de qualquer troca.
3. Repetir health, login, leitura de controle, isolamento e gravação idempotente. Exigir decisão registrada de operação e produto antes de retomar. Além do reinício do mesmo serviço, o [ensaio com duas revisões](../../.SPRINTS/evidencias/release/rollback.cjs) confirmou que fca1749 recusou a base migrada e voltou com a cópia anterior em 71 ms até health e 453 ms até a leitura autenticada. A origem permaneceu na versão 006. Faltam o ensaio no ambiente alvo e a confirmação de alerta externo pelo plantão.

## Aderência ao ReoliCode v0.1

Critério usado em cada área do [guia](../engineering/engineering.md) — registrar a evidência executada e a lacuna que impede aceite integral. Sem nota percentual.

| Área | Evidência | Lacuna |
| --- | --- | --- |
| ARC | Domínios separados e transporte compartilhado. Dos 158 arquivos JS e TS rastreados em Apps e scripts, o maior tem 396 linhas pelo wc -l | Validar concorrência com o banco escolhido para operação |
| QUA | Contratos, testes por pacote, falhas injetadas e jornada integrada | Completar matriz nativa, navegadores e carga |
| SEC | Sessões revogáveis, restrição por vínculo e instituição e auditoria | Dependências, revisão independente, retenção e proteção local |
| OPS | Menu, manifestos, monitor e recuperação em cópia | CMD real, metas e plantão |
| UI | Paleta preservada, estados de erro, teclado, larguras e axe | Validação humana assistida e dispositivos físicos |
| WFL | Commits por entrega, branch separada, verificações e pushes progressivos | Revisão humana e CI remota. O título de e143462 ficou em inglês |
| DOC | Guias, contratos, fichas, histórico e retomada | Repetição por outro operador em Windows |

## Checklist de lançamento em ordem

- [ ] Engenharia elimina alertas altos, repete a CI e confirma compatibilidade de API, assinatura e atualização móvel. Este host não tem Android SDK nem macOS com Xcode.
- [ ] Produto e acessibilidade observam as tarefas com famílias, profissionais, coordenação e crianças supervisionadas. Maia repete o menu no CMD.
- [ ] Privacidade e segurança aprovam dados, acesso, consentimento, retenção, controle de adulto, agregação e resposta a incidentes.
- [ ] Operação define responsáveis nominais, metas, plantão, domínio e ambiente de homologação. Repetir recuperação e reversão entre versões compatíveis.
- [ ] Com autorização específica, iniciar piloto restrito, conferir health e a jornada completa, observar métricas e ampliar em etapas somente com aceite registrado. Cada publicação, alteração de infraestrutura ou migração real exige decisão própria.
