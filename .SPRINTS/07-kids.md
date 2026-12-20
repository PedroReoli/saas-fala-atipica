# S07 · Kids

[Quadro](README.md) · [Etapa anterior](06-design.md) · [Próxima etapa](08-tutors.md) · [Guia relacionado](../.docs/product.md)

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

**Navegação.** Login, pedido de acesso, início, lembretes e saída precisam de estado explícito. Reservar gestão de conta a adultos. Lembretes infantis e confirmação de leitura seguem sem contrato v1 conforme .docs/migration.md. Não simular recebimento ou envio. A validação de uso e dos direitos das mídias permanece pendente.

### Entrega em validação

- Skills aplicadas pela equipe — subagentes, frontend-design, frontend, testes-unitarios e testar. O [seletor](../Apps/Kids/src/screens/DashboardScreen.tsx) abre seis jogos. [Partida](../Apps/Kids/src/screens/PlayScreen.tsx) interrompe voz ao pausar ou sair, desconta a pausa e separa a gravação local da confirmação remota. Dicas e incentivo sem ranking. Dois a quatro pares e três a cinco blocos nos jogos novos.
- Kids passou na checagem de tipos e nos 31 testes de regras, imagens e sincronização. Dois jogos novos concluídos em Chromium a 320 e 1366 px com callback de voz. Build web dev passou após isolar o cache do Metro em `9a9d025`. A primeira exportação reutilizou a porta de outro ensaio e o login falhou. A verificação do repositório recusou execução simultânea ao build e passou depois com 21 testes.
- Na raiz com dependências de scripts/browser e Chromium, configurar FALA_API_URL_DEV para http://127.0.0.1:18309/api, executar `npm run ops -- build Kids dev web` e `node scripts/browser/kids.cjs <pasta-payload>`. [Teste](../scripts/browser/kids.cjs) em 390 × 844 com API e SQLite em memória confirmou pausa, bloqueio do POST, recarga com segundo perfil sem dados, retorno ao primeiro e uma única gravação após sincronizar novamente. Outro ensaio perdeu a resposta após o commit no banco e deduplicou o reenvio.
- Permanecem em validação direitos de imagens, áudio em aparelho, crianças com supervisão e proteção local. Área separada por navegação, sem verificação de adulto. A fila em AsyncStorage preserva rodadas concluídas, sem criptografia própria. Fechar no meio descarta o desafio em curso. Nenhuma mídia nova distribuída. Próxima etapa técnica é validar a leitura pela família.

### 20/12/2026 · Primeiro acesso pelo Tutors

O [login](../Apps/Kids/src/screens/LoginScreen.tsx) aceita o convite gerado no Tutors para a conta infantil autenticada. O [cliente](../Apps/Kids/src/sync/client.ts) descarta a sessão rejeitada, envia o código apenas no corpo e confirma a existência de exatamente um perfil autorizado. Antes, o Kids só permitia entrar em perfil já vinculado e orientava o adulto a solicitar acesso independente por e-mail.

Passaram 55 testes do Kids, verificação de tipos e exportação web pelo Expo. O [roteiro Chromium](../scripts/browser/kids.cjs) removeu o vínculo sintético, confirmou a recusa do acesso, obteve convite pela API do responsável e entrou no Kids pelo código. Após o exercício da fila offline e dos cinco jogos, suspendeu a licença de teste e confirmou o bloqueio na sincronização. Foram decodificadas 54 imagens. Uma sessão aberta sem rede não recebe suspensão imediata. Testes nativos em aparelhos continuam pendentes.
