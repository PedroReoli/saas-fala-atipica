---
name: code-review
description: Revisa mudanças de código procurando bugs, regressões, riscos de segurança, contratos quebrados e lacunas de teste, com achados priorizados e evidência em linhas específicas. Use para diff, commit, PR ou branch; não use para auditoria ampla sem mudança, refatoração automática ou aprovação fictícia.
license: Proprietary
metadata:
  tipo: skill
  nome-exibicao: Code Review Orientado a Risco
  aliases: code-review, /code-review, revisar código, revisão de PR
  tags: skill, dev, review, pull-request, qualidade, seguranca, reolios
  camada: 3_folha
  dominio: tecnologia
  categoria: dev
  subtipo: skill
  hierarquia: "4"
  hub-pai: "[[hubs/skills/Skills - Dev Eng]]"
---

# Code Review Orientado a Risco

Encontre problemas introduzidos pela mudança. Preferência pessoal, reescrita completa e elogio genérico não são achados.

## Fronteiras

- Use `audit` para auditoria defensiva ampla de sistema, API ou configuração.
- Use `code-architecture-auditor` para estrutura, acoplamento e arquitetura além do diff.
- Use `security` para implementação/correção de segurança autorizada.
- Esta skill revisa uma mudança delimitada e não modifica código salvo quando o usuário pedir correção.

## Entrada mínima

Base de comparação, diff/commit/PR, objetivo da mudança, instruções do repositório, testes disponíveis e contexto de execução. Preserve alterações locais alheias e não presumir que descrição do autor prova comportamento.

## Procedimento

1. Confirmar base, escopo e estado do worktree; identificar arquivos gerados, vendorizados ou fora do review.
2. Ler instruções locais e os arquivos diretamente relacionados antes de concluir sobre o diff.
3. Reconstruir o contrato: comportamento anterior, mudança pretendida, entradas, estados, efeitos e consumidores.
4. Seguir fluxos afetados além das linhas alteradas: chamadas, tipos, persistência, autorização, concorrência, retries e compatibilidade.
5. Procurar primeiro falhas de alta consequência: perda/corrupção de dados, bypass, segredo, cobrança, duplicidade, indisponibilidade e quebra de API.
6. Verificar integridade de migrations e testes: sinalizar como `P0`/`P1` edição de migration já aplicada, criação de tabela exposta sem RLS/políticas explícitas ou alteração/enfraquecimento de testes apenas para mascarar falha no código.
7. Revisar funcionalidade, design, legibilidade, higiene de diff (ausência de arquivos temporários, headers de licença não solicitados e comentários inline redundantes), testes, documentação e observabilidade na proporção do risco.
8. Executar checks seguros e relevantes quando disponíveis; teste aprovado reduz incerteza, não prova ausência de bug.
9. Antes de registrar um achado, provar cenário, caminho afetado e diferença causada pelo patch. Se faltar evidência, registrar como pergunta ou hipótese, não bug.
10. Ordenar achados por prioridade e omitir nits que não ajudam a decisão, salvo solicitação explícita.

## Prioridade

- `P0`: dano crítico ou exploração imediata; bloqueia integração.
- `P1`: bug material, perda de dados, segurança ou contrato quebrado em fluxo provável.
- `P2`: problema real de manutenção, edge case ou teste ausente com impacto limitado.
- `P3`: melhoria não bloqueante. Marque como `Nit` quando for apenas polimento.

## Formato de achado

Cada achado deve conter título, prioridade, arquivo/linha, cenário de reprodução, impacto, evidência e correção mínima. Não agrupe problemas independentes. Se não houver achados, diga isso e liste testes/limitações sem inventar aprovação.

## Gate

- cada achado aponta para linha relevante do diff ou contexto necessário;
- o problema é causado ou exposto pela mudança revisada;
- prioridade corresponde a impacto e probabilidade;
- comentário critica o código, não a pessoa;
- comandos/testes executados e não executados estão separados;
- nenhuma alteração, aprovação, merge ou mensagem externa ocorreu sem autorização.

Consulte [evals.md](references/evals.md) e [sources.md](references/sources.md). Casos descritos não equivalem a revisão comportamental executada.
