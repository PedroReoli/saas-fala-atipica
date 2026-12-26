# S08 · Tutors

[Quadro](README.md) · [Etapa anterior](07-kids.md) · [Próxima etapa](09-pro.md) · [Guia relacionado](../.docs/product/product.md)

**Objetivo** — Mostrar ao responsável o que aconteceu e qual ação pode tomar hoje.

**Depende de** — S05–S07 e contrato de compartilhamento.

**Skills sugeridas** — `frontend-design`, `auth-seguranca`, `testar`. Conferir o [roteador](../.agents/SKILLS-ROUTER.json) e abrir apenas as pertinentes à tarefa.

## Por onde começar

Revisar [progresso](../.old-archives/mvp/tutors-706ff81/screens/ProgressScreen.tsx), [agenda](../.old-archives/mvp/tutors-706ff81/screens/AgendaScreen.tsx) e [dados locais](../.old-archives/mvp/tutors-706ff81/services/mocapService.ts). A tela inicial deve responder “O que aconteceu hoje?” e “O que faço agora?”.

## Ordem de execução

- [x] **S08.1** · Mostrar a criança selecionada de modo persistente. Ao trocar, limpar informações anteriores, ignorar respostas antigas e atualizar permissões.
- [x] **S08.2** · Reunir atividade recente, acompanhamento semanal e conquistas. Distinguir ausência de atividade, desempenho zero e sincronização pendente. Explicar cada indicador em linguagem comum.
- [x] **S08.3** · Integrar agenda compartilhada e confirmação de sessão. Exibir fuso local, alterações, cancelamento e nova tentativa quando faltar conexão.
- [x] **S08.4** · Exibir recomendações e relatórios liberados. Permitir feedback contextual ao profissional com confirmação de envio. Planejar biblioteca multimídia só após validar demanda.
- [x] **S08.5** · Remover substituições automáticas por dados simulados em ambiente real. Testar conta nova, vários responsáveis e perda de vínculo.

## Aceite verificável

| Cenário | Resultado a demonstrar |
| --- | --- |
| Troca rápida entre crianças | Resposta atrasada não troca o conteúdo ativo. Nenhum dado antigo permanece em cache visível |
| Agenda e relatório | A confirmação aparece no Pro. Relatório privado não é listado ou baixado. Revogação corta o acesso |
| Família sem atividade | A pessoa entende o próximo passo sem interpretar falta de dados como queda de desempenho |

## Se houver falha

Ocultar informação desatualizada quando o vínculo for incerto. Manter apenas confirmação de pendência segura e oferecer recarregamento. Reconciliar com o servidor antes de repetir uma escrita.

**Revisão sugerida** — Famílias e profissional responsável pelo compartilhamento.

## Registro da execução


### Execução técnica

Skills usadas pela equipe — subagentes, frontend-design, auth-seguranca e testar. O fluxo anterior misturava dados de demonstração no serviço local com percentuais de progresso e uma agenda separada. Código anterior preservado em histórico. Os módulos [Family](../Apps/Tutors/src/family/Family.tsx), [Activity](../Apps/Tutors/src/family/Activity.tsx), [Sharing](../Apps/Tutors/src/family/Sharing.tsx) e [API](../Apps/Tutors/src/family/api.ts) substituem o caminho ativo. Agora a sessão é volátil e os dados vêm de respostas validadas. Nenhum lembrete ou orientação é criado como exemplo na ausência de dados.

A checagem TypeScript passou. A instalação de Zod e expo-crypto revelou 53 alertas de dependências. Após atualização compatível sem forçar versões maiores restaram 27, sendo 4 altos e 23 moderados. Reavaliar antes da distribuição. Biblioteca multimídia e atendimento por pessoas permanecem fora deste ensaio.

O aplicativo passou em 14 testes com Node, incluindo integração com a API em memória. Sete testes de calendário e atividade passaram nos fusos UTC, São Paulo e Auckland. Cobertura de 101 rodadas, média zero, 54 horários paginados, conflito, múltiplos responsáveis, reenvio sem duplicação, revogação e falha de rede. Cinco cenários isolados de compartilhamento passaram com componentes nativos simulados.

Build web dev com a mesma configuração da S07 e `node scripts/browser/tutors.cjs <pasta-payload>` em Chromium 390 × 844. O [roteiro](../scripts/browser/tutors.cjs) atrasou o histórico da primeira criança até a troca, verificou o estado vazio da segunda, voltou, confirmou presença, consultou a confirmação como profissional, verificou a restrição do relatório, enviou uma mensagem e revogou o vínculo. No primeiro ensaio a atualização após envio já removeu o acesso antes do clique manual. Após aguardar a leitura terminar antes da revogação o teste passou. Rascunho e chave de mensagem duram enquanto a conversa está aberta. Validar dispositivos, leitor de tela e entendimento com famílias antes de liberar. Próximo passo técnico é substituir os alertas sem persistência no Pro.

### 20/12/2026 · Continuidade do acompanhamento

A [tela de recuperação](../Apps/Tutors/src/family/Continuity.tsx) permite substituir um profissional ativo ou indisponível, ou retomar o acompanhamento após saída do último profissional. A opção aparece nos perfis mesmo sem criança acessível. A API confirma a autorização do responsável ainda vinculado e exige aceite individual no PRO. Veja [acesso e limites](../.docs/privacy/data.md).

- Em SQLite em memória, o teste continuity.test.js passou em quatro verificações incluindo autorização, vencimento, usuário indevido, desistência, ocupação de cinco vagas, falha de auditoria com reversão e nova tentativa. O teste contract.test.js passou em duas verificações de rotas e exemplos.
- No Tutors passaram 23 testes, incluindo recuperação sem profissional, cancelamento, recusa do código cancelado e conferência de que mensagens e resumos antigos não reabriram. A verificação TypeScript passou.
- Sem migração de dados reais. Restam a revisão de representação legal, a retenção dos pedidos vencidos e o procedimento humano para casos sem responsável disponível.
- Exportação web Expo integrada com o plano e o resumo da conta. O [teste Chromium](../scripts/browser/tutors.cjs) verificou a contagem de sessões antes e depois de encerrar os outros acessos, leitura de objetivo e orientação vindos do PRO, retirada de vínculo e recuperação de outra criança após suspensão da última licença. O código foi gerado pela tela do Tutors e aceito pela API do profissional. Duas imagens decodificadas. O ensaio não utilizou dados pessoais nem aparelho físico.

### 21/12/2026 · Acompanhamento em casa

[Contrato e limites](../.docs/product/acompanhamento.md). A agenda semanal navega pelos próximos horários. O progresso destaca diversidade de brincadeiras e participação em dias distintos. O diário usa a conversa já autorizada com um profissional e deixa o destinatário visível antes do envio.

- Em Apps/Tutors, npm --prefix Apps/Tutors test passou com 26 casos. A checagem local com tsc --noEmit não apresentou erros. Novos testes cobrem a virada do ano, cancelamentos, autoria, título vazio e mensagens livres.
- O diário depende da lista de mensagens recentes. O aplicativo não arquiva uma cópia local de longo prazo. Testes em aparelhos físicos permanecem pendentes.
- A exportação Expo web com URL de loopback em 18309 passou. O [teste principal](../scripts/browser/tutors.cjs) e o [complementar](../scripts/browser/tutors-followup.cjs) passaram em Chromium com dados sintéticos, duas imagens verificadas, mudança de semana, envio bloqueado com título vazio e leitura da mensagem pelo destinatário. Essa validação antecede a integração de PIN.

### 21/12/2026 · Avisos locais, ajuda e PIN

[Preferências por perfil](../.docs/product/acompanhamento.md) em memória no Tutors. A tela Hoje usa os horários e as rodadas já recebidos. O painel também traz instruções para explorar atividades com a criança.

- Passaram os 29 testes com npm --prefix Apps/Tutors test, tsc --noEmit e a exportação Expo web. A regra de avisos foi separada em reminderRules.ts para evitar ambiguidade de importação no Windows.
- Os roteiros [principal](../scripts/browser/tutors.cjs) e [complementar](../scripts/browser/tutors-followup.cjs) passaram em Chromium com o build final e banco em memória. Foi conferida a separação dos avisos ao trocar e voltar de perfil, a ajuda, a rejeição de confirmação de PIN divergente, a gravação, a limpeza dos campos, a releitura e a remoção do PIN, além da agenda e entrega individual do diário. Duas imagens verificadas em cada execução. Sem push ou teste em dispositivo físico.

## 21/12/2026 · Vínculos da equipe

O responsável confirma a abertura e o encerramento de [conversas por dupla](../.docs/product/conversas.md) em Vínculos. TypeScript, 29 testes, exportação web e [jornada com dois profissionais](../scripts/browser/journey.cjs) passaram. O ensaio é sintético e não valida representação legal.

## Em casa · 21/12/2026

[Diário, álbum e rotina](../.docs/product/familia.md) disponíveis no Tutors com acesso por responsável. TypeScript e 29 testes do Tutors passaram. O teste integrado da API passou com dois responsáveis, isolamento entre perfis, autorização individual de leitura, retirada, novo vínculo, exclusão e repetição por identificador de envio. Sem uso de dados reais.

## Rodada local de 26/12/2026

Acolhimento, biblioteca pesquisável, relatório semanal e calendário privado com acontecimentos por data em [Família](../.docs/product/familia.md). npm --prefix Apps/Tutors run typecheck passou. O teste do pacote inicialmente herdou NODE_ENV=production e recusou o login fictício. Com NODE_ENV=test npm --prefix Apps/Tutors test passaram 32 testes. NODE_ENV=test node --test Apps/api/test/home.test.js passou com base sintética, inclusive revogação, isolamento, validação, idempotência e exclusão. Em cinco séries locais de 50 cálculos com 800 horários fictícios, a mediana de tempo do agrupamento semanal foi 367,1 ms antes e 56,4 ms com a indexação dos dias. Essa medição isolada não inclui renderização ou rede. Falta avaliação com famílias e aparelhos físicos.
