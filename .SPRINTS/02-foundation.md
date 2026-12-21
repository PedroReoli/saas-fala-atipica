# S02 · Repositório e ReoliCode

[Quadro](README.md) · [Etapa anterior](01-baseline.md) · [Próxima etapa](03-documentation.md) · [Guia relacionado](../.docs/engineering/engineering.md)

**Objetivo** — Preparar um clone limpo com regras consistentes e configuração privada separada.

**Depende de** — S01 e inventário de arquivos.

**Skills sugeridas** — `code-architecture-auditor`, `security`, `github-pro`. Conferir o [roteador](../.agents/SKILLS-ROUTER.json) e abrir apenas as pertinentes à tarefa.

## Por onde começar

Comparar o [padrão de engenharia](../.docs/engineering/engineering.md) com as regras instaladas. O repositório era público na revisão. Conferir a visibilidade novamente antes de publicar.

## Ordem de execução

- [x] **S02.1** · Revisar os oito arquivos extensos. Anotar para cada um fronteiras, consumidores, testes necessários e justificativa de eventual permanência. Resolver a diferença sobre as 750 linhas.
- [x] **S02.2** · Mapear artefatos rastreados fora de Apps, a pasta de logs aninhada e a diferença entre site e Apps/site. Identificar consumidores antes de propor remoção.
- [x] **S02.3** · Verificar se .privado, memórias, tokens e configurações reais ficam fora de commits. Definir os campos locais necessários e fornecer apenas modelos fictícios. Não replicar o perfil pessoal para a VPS.
- [x] **S02.4** · Revisar histórico de .env e logs sem imprimir valores. Classificar dados, comunicar exposição se confirmada e planejar rotação ou tratamento do histórico separadamente.
- [ ] **S02.5** · Testar os roteadores e arquivos de skills em clone Linux e Windows. Listar exceções locais, regras de commit e como preservar alterações de terceiros.

## Aceite verificável

| Cenário | Resultado a demonstrar |
| --- | --- |
| Clone sem perfil | Leitura das regras e seleção de skills funcionam sem dados pessoais |
| Arquivo local novo | Diretórios privados e arquivos de ambiente reais permanecem fora de git status. Exemplos autorizados aparecem |
| Arquivo já rastreado | Inventário identifica cada item, destino proposto e responsável. Uma regra de ignore sozinha não encerra o caso |

## Se houver falha

Interromper a publicação do conteúdo afetado se houver dados privados. Tratar eventual rotação e reescrita de histórico como operações próprias, com autorização e impacto documentados.

**Revisão sugerida** — Manutenção do repositório e responsável pela segurança.

## Registro da execução

### Revisão de coesão em 97417ca

Revisão estática de imports, chamadas e caminhos com `git grep` e `git ls-files`. Manter os pontos de entrada até cobrir os consumidores. Os testes abaixo são critérios para extração, ainda sem execução nesta revisão.

| Arquivo e consumidor | Decisão e motivo | Regressão necessária |
| --- | --- | --- |
| Tutors · mocapService.ts → DashboardScreen | S08 migrar getTutorProfile e separar exemplos do serviço de dados. Único consumidor externo encontrado, via require | Perfil sem vínculo, rede ausente, isolamento de crianças |
| Kids · PalavrasGameScreen.tsx → AppNavigator | S07 separar montagem e validação da palavra dos temporizadores e envio da rodada | Letras repetidas, pausa, conclusão offline e reenvio único |
| API · routes/pro.js → server.js, apiService e mockDataService do Pro | S05 separar pacientes, sessões, agenda, relatórios e parcerias. Cada recurso exige autorização própria | Comparar contratos, negar acesso após revogação, impedir duas reservas simultâneas |
| Pro · PatientDetailsPage.tsx → Routes/index | S09 separar histórico e anexos do cadastro para preservar versões e permissões | Troca de paciente, edição conflitante e anexo recusado |
| Tutors · ProgressScreen.tsx → AppNavigator | S08 separar transformação de dados da seleção e inscrição em eventos. Remover exemplos em falha | Resposta tardia de outra criança, erro, vazio e nota zero |
| auto/Usabilidade · analise-usabilidade.py → run-analise-usabilidade.bat | Manter isolado fora do produto. Se retomado, separar leitura HTML, cálculo SUS e exportação Excel antes de ampliar | Amostra sintética conhecida, linha incompleta, planilha sem identificadores |
| Tutors · AgendaScreen.tsx → AppNavigator | S08 separar seleção por criança e confirmação do calendário | Mudança de fuso, confirmação repetida, falha e troca de perfil |
| Pro · ReportsPage.tsx → Routes/index | S09 separar consulta da lista, geração e anexos. A rota individual não fornece a lista | Lista vazia, erro, download sem permissão e persistência após reabrir |

### Destino proposto dos artefatos

| Caminho rastreado | Consumo e ação sugerida | Responsável |
| --- | --- | --- |
| `site/.env` | Sem pacote na raiz site. Scripts usam Apps/site. Desrastrear, preservar localmente e revisar histórico à parte | Manutenção e segurança |
| `site/next-env.d.ts`, `site/tsconfig.tsbuildinfo` | Gerados por Next e TypeScript, sem consumidor encontrado na raiz. Desrastrear e ignorar | Site |
| `.expo/README.md`, `.expo/settings.json` | Estado local do Expo na raiz. Kids e Tutors iniciam nos próprios pacotes. Desrastrear e ignorar | Mobile |
| `Apps/Apps/logs/**/*.json` | Um arquivo. Apps/api/src/utils/logger.js acrescenta Apps ao diretório Apps. Desrastrear e corrigir destino para Apps/logs, que já ignora JSON. Revisar histórico em separado | API e segurança |
| `auto/Usabilidade/` | BAT chama Python com manifesto próprio. Preservar os três arquivos fora da execução do produto | Manutenção |

### 20/12/2026 · EM VALIDAÇÃO

Codex com `subagentes` para inventário e configuração por pacote e `testar` para regressões de configuração e logs. Base caa53e0. As seis remoções acima foram do índice, preservando cópias locais. Em 0e4b48f o arquivo de ambiente continha 22 entradas com prefixo NEXT_PUBLIC_. Em 5706f52 o log continha 46 requisições com caminhos e metadados. O histórico público conserva os dois objetos. Não houve confirmação de segredo ativo, rotação ou reescrita. Revisão de finalidade e de eventual revogação cabe aos proprietários das integrações.

- c4b9e64 · `node scripts/checks/check-repository.mjs` retornou 0 em Linux. Conferiu 185 skills, 33 regras, caixa dos caminhos, presença no índice e exclusões, incluindo exemplos permitidos. Sem memórias privadas no índice. Falta repetir em Windows.
- aa5109d · `node --test Apps/api/test/logging.test.js` passou. Subir com PORT=18306 mostrou somente 127.0.0.1 no ss. Health online e docs.json com servidor relativo. Marcador da query ausente em Apps/logs. Não cobre as mensagens de todos os roteadores do legado.
- f297b66 · `node --test Apps/Pro/tests/endpoints.test.mjs` passou em 3 casos. Vite isolado rejeitou ausência da URL e aceitou porta 18301 com barra final. Tipo do projeto completo continua com os mesmos 111 erros.
- Para desfazer uma alteração funcional, reverter o commit do pacote em branch de teste. Preservar a exclusão dos artefatos históricos. Revisão humana e execução em Windows pendentes.
- `node --test scripts/checks/mobile-config.test.mjs` passou nos dois pacotes, dez entradas por aplicativo. Exportações web com EXPO_PUBLIC_API_BASE_URL terminada em :18379/api/ passaram. Chromium interceptou HTTP e Socket.IO na porta correta. Sem dist, a S01 tinha dez erros de tipos no Kids. A exclusão do bundle gerado mantém os mesmos dez com dist presente e elimina o estouro. Tutors caiu de cinco para quatro erros após corrigir a URL do perfil.

### 20/12/2026 · Nova verificação ReoliCode v0.1

[Relatório e comandos](../.docs/engineering/reolicode.md). Na base 5832b34, Linux com Node 22.23.5, a análise encontrou 124 módulos e 221 arestas locais, sem ciclos ou dependências proibidas no recorte. A primeira execução classificou indevidamente imports do índice de shared/web. Corrigida a resolução da pasta e incluída regressão. Três testes do verificador passaram. A única ocorrência de 750 linhas ou mais é a automação de usabilidade de 831 linhas, com revisão manual registrada.

Em cópia de Apps/api extraída de 5832b34 com as dependências locais e dados sintéticos, 20 testes de contrato, logs, identidade, instituição, recuperação e privacidade passaram sem falhas ou saltos. O recorte antecede o novo licenciamento. Permanecem pendentes a confirmação Windows, o tratamento da fila legada e web, revisão humana e validação no ambiente de destino.

Nova leitura após integrar licença profissional e site comercial. A [saída do verificador](evidencias/licencas/arquitetura.json) registra 130 módulos, 234 dependências e uma revisão de modularização. Passaram os três testes do verificador e os 31 testes da raiz. O [roteiro da candidata](../scripts/release/verify-candidate.mjs) passa a conferir as fronteiras após instalar e checar as dependências. O ensaio local por etapas não substitui a CI do commit final.

## Reorganização local após o PR 1

O inventário passou de 221 módulos e 459 dependências para 222 módulos e 460 dependências. A nova política operacional remove a dependência do núcleo HTTP e Socket.IO em relação ao módulo administrativo. A primeira análise encontrou sete imports da interface compartilhada na Institution com profundidade incorreta. Corrigidos os caminhos, npm run check:architecture passou sem erros. A revisão por tamanho continua limitada ao script histórico de usabilidade. Os testes do verificador cobrem a direção da dependência entre núcleo e domínio.

Validação local em etapas com dados sintéticos. A API passou em 109 testes. Admin e Institution passaram em cinco testes cada, lint e build. npm run check passou em 31 testes. Oito testes de arquitetura, inventário e push passaram. npm run check:concurrency passou e a verificação offline do pacote de desenvolvimento da API confirmou 36 migrações e 94 caminhos. A candidata completa exige Git limpo e não foi gerada. Nenhuma publicação.
