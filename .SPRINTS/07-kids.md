# S07 · Kids

[Quadro](README.md) · [Etapa anterior](06-design.md) · [Próxima etapa](08-tutors.md) · [Guia relacionado](../.docs/product/product.md)

**Objetivo** — Permitir que a criança jogue, receba incentivo e retome sem perder a rodada.

**Depende de** — S05, S06 e conteúdo com direitos de uso definidos.

**Skills sugeridas** — `frontend-design`, `testes-unitarios`, `testar`. Conferir o [roteador](../.agents/SKILLS-ROUTER.json) e abrir apenas as pertinentes à tarefa.

## Por onde começar

Partir dos [quatro jogos](../.old-archives/mvp/kids-4e961bf/screens/DashboardScreen.tsx) e da [tela de Palavras](../.old-archives/mvp/kids-4e961bf/screens/PalavrasGameScreen.tsx). Começar com uma única rodada completa. Separar regra do jogo, áudio, progresso e apresentação.

## Ordem de execução

- [x] **S07.1** · Substituir decisões textuais excessivas por imagens reconhecíveis. Facilitar repetir instrução, silenciar, pausar, recomeçar e voltar. Reservar ações de conta ao responsável.
- [x] **S07.2** · Revisar Igual ou Diferente, Cena Certa, Adivinha e Palavras. Validar acerto, nova tentativa, dica gradual e conclusão para cada jogo.
- [ ] **S07.3** · Criar associação imagem e som com conteúdo autorizado, opção de repetição e alternativa visual. Adaptar o reforço positivo às preferências de movimento e som.
- [ ] **S07.4** · Adicionar Memória Auditiva por pares e Monte a Frase por blocos. Testar toque como alternativa a arrastar. Validar dificuldade e tempo de ajuda com o público.
- [x] **S07.5** · Persistir a tentativa com identificador por rodada e estado de sincronização. Separar conquistas por criança. Recuperar após encerramento e reconexão sem duplicação.

## Aceite verificável

| Cenário | Resultado a demonstrar |
| --- | --- |
| Sem leitura ou sem áudio | A atividade de referência pode ser iniciada por imagem. O conteúdo sonoro tem alternativa apropriada à tarefa |
| Falha de rede e reinício | Progresso pendente reaparece e sincroniza uma vez. Um segundo perfil não enxerga a tentativa |
| Interrupção | Pausar e sair interrompem sons e temporizadores. A criança consegue voltar à escolha sem ajuda no teste supervisionado |

## Se houver falha

Desabilitar apenas a nova atividade com problema. Preservar progresso e tentativas pendentes. Não lançar conteúdo sem revisão de uso e adequação.

**Revisão sugerida** — Famílias, profissionais e participantes com supervisão e autorização.

## Registro da execução


### Kids · inventário anterior à S07

Em 4ad12ee, revisão de Apps/Kids/src, JSON de conteúdo e PNG rastreados em src/assets/images. Os dados dos quatro jogos e os mapas estáticos de imagens em services funcionam sem chamadas HTTP. Reutilizar conteúdo após validar coerência e direitos. Separar modelo JSON do item renderizado (`ImageSourcePropType`). Não importar usuarios.json, mockAuthService ou os lembretes de exemplo para a jornada autenticada.

| Jogo | Preservar | Risco e teste de regressão |
| --- | --- | --- |
| Igual ou Diferente | Mesmo objeto em ilustrações distintas, dois botões, três níveis, dica e reforço. 12 variações mapeadas de quatro objetos, 32 PNG no diretório | Em igualDiferenteService, 'tudo' concatena níveis com IDs repetidos. Índices distintos podem representar a mesma casa. Deduplicar por ID e exigir resposta igual se e somente se IDs coincidem. Conferir a última resposta no total enviado |
| Cena Certa | Associar cena a uma entre três frases, níveis de posição, ação e ação com destinatário. 11 PNG para 11 cenas, distribuídas em 3/4/4 | Configuração pede 12. Usar tamanho obtido. Reaproveitar ilustrações e frase certa também em Monte a Frase. Validar leitura opcional e dica visual sem antecipar solução |
| Adivinha | GuessGameScreen mostra o objeto e quatro opções textuais. Seis alvos (3 animais, 2 frutas, bola) repetidos duas vezes. Seis mapeados e livro.png extra | Faltam seis sombras e dez distratores na pasta (lápis, borboleta, pera, tesoura, morango, tigre, laranja, uva, caderno, leão). A tela anterior não os renderiza. Para alternativas ilustradas, sortear entre imagens disponíveis. getRandomItem remapeia imagem já resolvida e pode retornar null |
| Palavras | Toque para colocar ou remover peça, sílabas, completar lacunas, ordenar letras, nova tentativa e dica. 16 PNG referenciados entre 21 disponíveis | Dashboard fixa animais (9 itens). Alimentos tem 4, objetos 3, com níveis vazios. Limitar pela oferta, testar letras repetidas, acentos e lacunas. Não usar bônus como score da API |

**Tipos.** `node_modules/.bin/tsc --noEmit --pretty false` reproduziu dez erros, todos de Cena Certa. Validar dificuldade 1, 2 ou 3 ao ler JSON (cenaCertaService.ts:45–47). Calcular erros com totalCenas menos acertos (CenaCertaScreen.tsx:228). Usar StyleProp de ViewStyle e TextStyle para estilos condicionais das linhas 394–401.

**Áudio e retomada.** Nenhum áudio mp3, wav, m4a, aac ou ogg rastreado no Kids. Considerar voz local opcional em português com alternativa visual, repetir e parar na pausa, perda de foco e saída. Memória Auditiva pode reaproveitar pares de nomes e imagens. Testar aparelho sem voz offline. O hook useAPIIntegration abandona envios sem rede, progressService não persiste e temporizadores podem enviar o estado anterior ao toque. Persistir seleção e ordem por conta e criança, consolidar a resposta antes de concluir e gravar a tentativa imutável antes da rede. Repetir requestId, playedAt e conteúdo em POST /api/v1/children/:childId/attempts. Só remover da fila após resposta confirmada. Conferir expiração, revogação e troca de perfil.

**Navegação.** Login, pedido de acesso, início, lembretes e saída precisam de estado explícito. Reservar gestão de conta a adultos. Lembretes infantis e confirmação de leitura seguem sem contrato v1 conforme .docs/api/migration.md. Não simular recebimento ou envio. A validação de uso e dos direitos das mídias permanece pendente.

### Entrega em validação

- Skills aplicadas pela equipe — subagentes, frontend-design, frontend, testes-unitarios e testar. O [seletor](../Apps/Kids/src/screens/DashboardScreen.tsx) abre seis jogos. [Partida](../Apps/Kids/src/screens/PlayScreen.tsx) interrompe voz ao pausar ou sair, desconta a pausa e separa a gravação local da confirmação remota. Dicas e incentivo sem ranking. Dois a quatro pares e três a cinco blocos nos jogos novos.
- Kids passou na checagem de tipos e nos 31 testes de regras, imagens e sincronização. Dois jogos novos concluídos em Chromium a 320 e 1366 px com callback de voz. Build web dev passou após isolar o cache do Metro em `9a9d025`. A primeira exportação reutilizou a porta de outro ensaio e o login falhou. A verificação do repositório recusou execução simultânea ao build e passou depois com 21 testes.
- Na raiz com dependências de scripts/browser e Chromium, configurar FALA_API_URL_DEV para http://127.0.0.1:18309/api, executar `npm run ops -- build Kids dev web` e `node scripts/browser/kids.cjs <pasta-payload>`. [Teste](../scripts/browser/kids.cjs) em 390 × 844 com API e SQLite em memória confirmou pausa, bloqueio do POST, recarga com segundo perfil sem dados, retorno ao primeiro e uma única gravação após sincronizar novamente. Outro ensaio perdeu a resposta após o commit no banco e deduplicou o reenvio.
- Permanecem em validação direitos de imagens, áudio em aparelho, crianças com supervisão e proteção local. Área separada por navegação, sem verificação de adulto. A fila em AsyncStorage preserva rodadas concluídas, sem criptografia própria. Fechar no meio descarta o desafio em curso. Nenhuma mídia nova distribuída. Próxima etapa técnica é validar a leitura pela família.

### 20/12/2026 · Primeiro acesso pelo Tutors

O [login](../Apps/Kids/src/screens/LoginScreen.tsx) aceita o convite gerado no Tutors para a conta infantil autenticada. O [cliente](../Apps/Kids/src/sync/client.ts) descarta a sessão rejeitada, envia o código apenas no corpo e confirma a existência de exatamente um perfil autorizado. Antes, o Kids só permitia entrar em perfil já vinculado e orientava o adulto a solicitar acesso independente por e-mail.

Passaram 55 testes do Kids, verificação de tipos e exportação web pelo Expo. O [roteiro Chromium](../scripts/browser/kids.cjs) removeu o vínculo sintético, confirmou a recusa do acesso, obteve convite pela API do responsável e entrou no Kids pelo código. Após o exercício da fila offline e dos cinco jogos, suspendeu a licença de teste e confirmou o bloqueio na sincronização. Foram decodificadas 54 imagens. Uma sessão aberta sem rede não recebe suspensão imediata. Testes nativos em aparelhos continuam pendentes.

### 20/12/2026 · Plano da equipe e preferências

O [PRO](../Apps/Pro/src/clinical/CarePlan.tsx) edita um objetivo corrente por profissional com orientação para casa, jogo e evolução de estado. O editor começa privado. A opção em andamento compartilha com a equipe e os responsáveis vinculados e recomenda o jogo. Concluir retira a sugestão e preserva o texto compartilhado. Pausar retira o texto da equipe e da família. A [migração 015](../Apps/api/migrations/015-care-plan.sql) pausa a meta ao encerrar o vínculo do autor. A licença vencida interrompe a visibilidade enquanto durar o impedimento. Uma edição concorrente exige releitura.

A [API do plano](../Apps/api/src/care/care-plan.js) não consulta as notas clínicas. A visualização infantil recebe apenas identificadores de jogos ativos, sem repetição e sem nomes ou orientações. O Kids consulta na sincronização, prioriza os jogos sugeridos e mantém todas as outras escolhas. A API compatível deve ser instalada antes do Kids. A resposta 404 é interpretada como perda do vínculo.

As [preferências](../Apps/Kids/src/navigation/usePreferences.ts) de som, ritmo de fala, dificuldade e menu tranquilo são locais. No navegador, duram apenas a sessão em memória. No app nativo, o responsável pode escolher salvar ou apagar no SecureStore por origem, conta e perfil. O menu tranquilo usa fundo neutro e oculta as estrelas. A área do responsável não comprova identidade adulta. Faltam testes de persistência e voz nos dispositivos reais.

Testes locais em dados sintéticos. O Kids passou em 58 testes, verificação de tipos e exportação web do Expo. O PRO passou em verificação de tipos, lint dos módulos alterados e build Vite. Os [dois testes do editor](../Apps/Pro/test/care.test.mjs) e o [teste de integração da API](../Apps/api/test/care-plan.test.js) passaram, incluindo rejeição de campos privados, autores alheios, perfil institucional, conflito de versão, expiração de licença, revogação e minimização da auditoria.

No ensaio integrado em Chromium, a primeira seleção do campo obrigatório aguardava nome exato sem asterisco. A primeira exportação direta do Expo também reutilizou uma origem anterior no cache. A repetição usou diretório temporário próprio e conferiu o endpoint no bundle, como no fluxo oficial. O axe identificou divergência entre o nome acessível e o texto da sugestão. O botão recomendado passou a usar o nome derivado do conteúdo, conferido pelo seletor de função. A execução final passou com o PRO a 1366 e 320 px e o Kids a 390 px nos modos colorido e tranquilo. O profissional publicou um objetivo, o Kids priorizou Palavras, o adulto escolheu voz mais lenta, menu tranquilo e segundo nível. Após pausa do objetivo pelo PRO, a próxima sincronização removeu o destaque. Verificações automatizadas de acessibilidade e largura sem falhas nesses estados.

### 21/12/2026 · Avatar, comunicação e apoio à rotina

O [editor](../Apps/Kids/src/avatar/Studio.tsx) oferece nove categorias, miniaturas, sorteio, desfazer e descarte. O desenho acompanha o início e a conclusão da rodada. O [guia do módulo](../.docs/product/avatar.md) descreve a separação dos dados por perfil, a exclusão local, as oito mensagens, as três rotinas e a dificuldade adaptável opcional por jogo.

Passaram `npm --prefix Apps/Kids run typecheck`, `NODE_ENV=test npm --prefix Apps/Kids test` (64 testes) e exportação web Expo com API em loopback. A primeira localização do teste cruzava a fronteira do app. Após mover o [fluxo de teste](../scripts/browser/avatar.cjs) para a pasta do navegador, `node scripts/checks/check-reolicode.mjs` retornou sem erros. O teste em Chromium com SQLite em memória passou nas larguras de 320, 390 e 1280 px para os limites dos botões. Em 390 px conferimos visualmente o editor, salvamento, sorteio, desfazer, descarte, remoção, comunicação sem som, conclusão e retorno na rotina de lavar as mãos. O ensaio decodificou 54 imagens.

Continuam pendentes o teste do SecureStore em Android e iOS, a síntese de voz nos aparelhos e a validação supervisionada da compreensão dos símbolos e do ajuste de dificuldade. A área do responsável ainda não verifica identidade adulta.

### 21/12/2026 · PIN opcional pelo Tutors

A [trava de ajustes](../.docs/product/avatar.md#trava-opcional-dos-ajustes) usa o recurso [settings-pin](../Apps/api/src/identity/settings-pin.js) da API com a migração 019. A área do responsável agora consulta a proteção a cada abertura. Sem PIN, o aviso indica como ativar. Sem confirmação, os ajustes ficam indisponíveis. A primeira execução do ensaio de suspensão mostrou que a sincronização também ficou bloqueada. Movemos a ação para fora da trava, junto com a saída da conta, para que a perda do vínculo possa ser confirmada.

Em ambiente sintético, passaram os três testes de contrato e PIN da API, 65 do Kids e 26 do Tutors, checagem de tipos dos dois clientes, exportações Expo web, arquitetura e os ensaios Chromium [Kids](../scripts/browser/kids.cjs), [avatar](../scripts/browser/avatar.cjs), [PIN no Kids](../scripts/browser/settings-pin.cjs) e [PIN no Tutors](../scripts/browser/tutor-pin.cjs). Os cenários cobrem licença suspensa, PIN errado, configuração, remoção, bloqueio offline e saída. Resta validar em aparelhos. A trava limita o acesso casual aos ajustes nas versões atualizadas. Não substitui autorização na API.

### 21/12/2026 · Fila web protegida

Novas tentativas na web usam [AES-GCM e chave não exportável por origem](../.docs/product/avatar.md#rodadas-offline-na-web). Passaram 68 testes Kids, verificação de tipos e exportação Expo web. O [ensaio Kids](../scripts/browser/kids.cjs) conferiu o formato cifrado e a chave no IndexedDB, recarregou a página, conferiu a fila, simulou perda do recibo e verificou a remoção após reenvio único. O [ensaio isolado](../scripts/browser/queue.cjs) passou em Chromium com duas abas iniciando o mesmo cofre e recusou nova chave após perda da anterior com conteúdo pendente. Só usamos registros sintéticos. Permanecem pendentes a política de retenção e a validação em navegadores dos dispositivos de destino. Registros JSON antigos continuam legíveis até a sincronização.

## 21/12/2026 · Mapa e personalização

[Mapa, companheiro e apoio visual](../.docs/product/universo.md) com doze finais. 71 testes do Kids passaram nesta fase. O primeiro TypeScript aguardava o módulo Practice da frente paralela.

A nova execução do TypeScript com Practice passou. O roteiro do avatar em Chromium verificou o mapa com pausa, cenário, companheiro e personalização de frases e passos.

## 21/12/2026 · Minhas atividades

O [cliente de atividades](../Apps/Kids/src/screens/Practice.tsx) abre apenas prescrições disponíveis, com figuras vetoriais ou palavras, áudio opcional e ordem sorteada. O TypeScript passou. A API conferiu que não envia gabarito e que o reenvio da resposta não conta uma segunda rodada. As atividades da [Oficina](../.docs/product/studio.md) exigem rede, separadas dos onze jogos offline.

## Álbum, ritmo e regressão visual · 26/12/2026

- O [guia do Kids](../.docs/product/universo.md) descreve as 17 medalhas, quatro molduras virtuais, cinco histórias, trilha local e perfis sensoriais. A dificuldade consulta a equipe e preserva a rodada iniciada.
- npm --prefix Apps/Kids run typecheck e npm --prefix Apps/Kids test passaram, 77 testes, além da exportação Expo Web local. Os roteiros kids, avatar e [collection](../scripts/browser/collection.cjs) passaram em Chromium. O último desligou a conexão após entrar e verificou narrativa, trilha, medalhas e troca de folhas. Conferiu limites horizontais de botões em 320, 390 e 960 px. Depois de ajustar a proteção da exclusão nativa de uma coleção ilegível e renomear o módulo de pistas, foram repetidos tipos, testes, exportação e comparação visual do login.
- Desempenho de syncProgress, com 20 rodadas e recibos simulados no mesmo adaptador em memória. Na revisão d36a489 eram três chamadas de getAllKeys e 60 leituras de itens. Nesta árvore foram duas chamadas e 40 leituras. A fila terminou vazia em ambos os casos. O teste automatizado protege as duas varreduras. Esses números não medem tempo de resposta no aparelho.
- O [comparador visual](../scripts/browser/visual.cjs) gerou e conferiu 12 referências temporárias com Chromium 157.0.8103.78, em 390 e 1280 px, para os cinco logins e a página inicial do site. Um exemplo sintético com texto modificado produziu duas divergências e saída 1. A tentativa de sobrescrita da referência também foi recusada. As comparações confirmam repetibilidade local e exigem revisão humana das referências antes de adoção em CI.
- Pendências de validação em dispositivos Android e iOS, especialmente o SecureStore, e revisão das pistas com famílias e profissionais. Sem publicação.

## Revisão de jogos e figuras para o piloto · 26/12/2026

[Revisão pedagógica e limites](../.docs/product/jogos.md) para os onze jogos. A rodada passa a oferecer 22 ideias de brincadeira em dupla, duas por jogo. As atividades de comparação, rimas, agrupamento e sequência explicam a escolha. A montagem de frases inclui duas cenas adicionais do acervo. A grade local de inspeção em Chromium carregou 71 PNG. Falta validar reconhecimento com crianças, pronúncia em aparelhos e direitos das imagens.

Com NODE_ENV=test, npm --prefix Apps/Kids test passou 82/82. npm --prefix Apps/Kids run typecheck e git diff --check nos arquivos de jogos passaram. A primeira verificação do índice geral apontou dois scripts de loja ainda sem links no índice de navegador durante a integração.
