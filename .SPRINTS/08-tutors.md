# S08 · Tutors

[Quadro](README.md) · [Etapa anterior](07-kids.md) · [Próxima etapa](09-pro.md) · [Guia relacionado](../.docs/product.md)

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

A [tela de recuperação](../Apps/Tutors/src/family/Continuity.tsx) permite substituir um profissional ativo ou indisponível, ou retomar o acompanhamento após saída do último profissional. A opção aparece nos perfis mesmo sem criança acessível. A API confirma a autorização do responsável ainda vinculado e exige aceite individual no PRO. Veja [acesso e limites](../.docs/data.md).

- Em SQLite em memória, o teste continuity.test.js passou em quatro verificações incluindo autorização, vencimento, usuário indevido, desistência, ocupação de cinco vagas, falha de auditoria com reversão e nova tentativa. O teste contract.test.js passou em duas verificações de rotas e exemplos.
- No Tutors passaram 23 testes, incluindo recuperação sem profissional, cancelamento, recusa do código cancelado e conferência de que mensagens e resumos antigos não reabriram. A verificação TypeScript passou.
- Sem migração de dados reais. Restam a revisão de representação legal, a retenção dos pedidos vencidos e o procedimento humano para casos sem responsável disponível.
- Exportação web Expo integrada com o plano e o resumo da conta. O [teste Chromium](../scripts/browser/tutors.cjs) verificou a contagem de sessões antes e depois de encerrar os outros acessos, leitura de objetivo e orientação vindos do PRO, retirada de vínculo e recuperação de outra criança após suspensão da última licença. O código foi gerado pela tela do Tutors e aceito pela API do profissional. Duas imagens decodificadas. O ensaio não utilizou dados pessoais nem aparelho físico.
