# S07 · Kids

[Quadro](README.md) · [Etapa anterior](06-design.md) · [Próxima etapa](08-tutors.md) · [Guia relacionado](../.docs/product.md)

**Objetivo** — Permitir que a criança jogue, receba incentivo e retome sem perder a rodada.

**Depende de** — S05, S06 e conteúdo com direitos de uso definidos.

**Skills sugeridas** — `frontend-design`, `testes-unitarios`, `testar`. Conferir o [roteador](../.agents/SKILLS-ROUTER.json) e abrir apenas as pertinentes à tarefa.

## Por onde começar

Partir dos [quatro jogos](../Apps/Kids/src/screens/DashboardScreen.tsx) e da [tela de Palavras](../Apps/Kids/src/screens/PalavrasGameScreen.tsx). Começar com uma única rodada completa. Separar regra do jogo, áudio, progresso e apresentação.

## Ordem de execução

- [ ] **S07.1** · Substituir decisões textuais excessivas por imagens reconhecíveis. Facilitar repetir instrução, silenciar, pausar, recomeçar e voltar. Reservar ações de conta ao responsável.
- [ ] **S07.2** · Revisar Igual ou Diferente, Cena Certa, Adivinha e Palavras. Validar acerto, nova tentativa, dica gradual e conclusão para cada jogo.
- [ ] **S07.3** · Criar associação imagem e som com conteúdo autorizado, opção de repetição e alternativa visual. Adaptar o reforço positivo às preferências de movimento e som.
- [ ] **S07.4** · Adicionar Memória Auditiva por pares e Monte a Frase por blocos. Testar toque como alternativa a arrastar. Validar dificuldade e tempo de ajuda com o público.
- [ ] **S07.5** · Persistir a tentativa com identificador por rodada e estado de sincronização. Separar conquistas por criança. Recuperar após encerramento e reconexão sem duplicação.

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

Usar o [modelo de evidência](README.md#registro-de-evidência). Sem evidência de execução desta etapa.
