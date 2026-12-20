# S08 · Tutors

[Quadro](README.md) · [Etapa anterior](07-kids.md) · [Próxima etapa](09-pro.md) · [Guia relacionado](../.docs/product.md)

**Objetivo** — Mostrar ao responsável o que aconteceu e qual ação pode tomar hoje.

**Depende de** — S05–S07 e contrato de compartilhamento.

**Skills sugeridas** — `frontend-design`, `auth-seguranca`, `testar`. Conferir o [roteador](../.agents/SKILLS-ROUTER.json) e abrir apenas as pertinentes à tarefa.

## Por onde começar

Revisar [progresso](../Apps/Tutors/src/screens/ProgressScreen.tsx), [agenda](../Apps/Tutors/src/screens/AgendaScreen.tsx) e [dados locais](../Apps/Tutors/src/services/mocapService.ts). A tela inicial deve responder “O que aconteceu hoje?” e “O que faço agora?”.

## Ordem de execução

- [ ] **S08.1** · Mostrar a criança selecionada de modo persistente. Ao trocar, limpar informações anteriores, ignorar respostas antigas e atualizar permissões.
- [ ] **S08.2** · Reunir atividade recente, acompanhamento semanal e conquistas. Distinguir ausência de atividade, desempenho zero e sincronização pendente. Explicar cada indicador em linguagem comum.
- [ ] **S08.3** · Integrar agenda compartilhada e confirmação de sessão. Exibir fuso local, alterações, cancelamento e nova tentativa quando faltar conexão.
- [ ] **S08.4** · Exibir recomendações e relatórios liberados. Permitir feedback contextual ao profissional com confirmação de envio. Planejar biblioteca multimídia só após validar demanda.
- [ ] **S08.5** · Remover substituições automáticas por dados simulados em ambiente real. Testar conta nova, vários responsáveis e perda de vínculo.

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

Usar o [modelo de evidência](README.md#registro-de-evidência). Sem evidência de execução desta etapa.
