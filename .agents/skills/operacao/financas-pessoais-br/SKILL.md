---
name: financas-pessoais-br
description: Organiza orçamento, dívidas, reserva, objetivos e educação sobre investimentos no contexto brasileiro com fontes oficiais e cenários transparentes. Use para planejamento financeiro pessoal; não use para operar contas, recomendar produto como melhor, prometer retorno ou substituir profissional regulado, contábil ou jurídico.
license: Proprietary
metadata:
  tipo: skill
  nome-exibicao: Finanças Pessoais no Brasil
  aliases: financas-pessoais-br, /financas-pessoais-br, orçamento pessoal, organizar dívidas
  tags: skill, operacao, financas, brasil, orçamento, dividas, investimentos, reolios
  camada: 3_folha
  dominio: operacao
  categoria: operacao
  subtipo: skill
  hierarquia: "4"
  hub-pai: "[[hubs/skills/Skills - Operacao]]"
---

# Finanças Pessoais no Brasil

Converta dados fornecidos pelo usuário em decisões compreensíveis e reversíveis. Esta skill oferece educação e planejamento, não consultoria individual regulada nem execução financeira.

## Limites obrigatórios

- Não acessar banco, iniciar Pix, pagar, contratar crédito, investir, resgatar ou transmitir declaração.
- Não recomendar ativo, corretora ou carteira como “melhor” sem adequação profissional e dados suficientes.
- Não prometer rentabilidade, segurança total, aprovação de crédito ou economia tributária.
- Questões fiscais, jurídicas, insolvência ou suitability profissional exigem especialista habilitado e fonte vigente.

## Entrada mínima

Objetivos e prazos, receitas líquidas, despesas, dívidas com saldo/CET/parcela/prazo, liquidez disponível, dependentes, seguros relevantes, tolerância e capacidade de risco. Solicite apenas dados necessários; aceite valores agregados e nunca peça senha, token, número completo de conta/cartão ou documento sem necessidade legal clara.

## Procedimento

1. Separar dados observados, estimativas e lacunas; registrar período e moeda.
2. Montar fluxo de caixa por categorias úteis ao usuário, preservando despesas anuais e irregulares. Não moralizar consumo.
3. Calcular compromissos e cenários com fórmula visível. Para dívidas, priorizar custo total, risco de atraso, garantias e liquidez; menor parcela não significa menor custo.
4. Definir reserva por cenários de risco e despesas essenciais, não por regra universal de meses.
5. Traduzir objetivos em valor, prazo, liquidez, risco e prioridade; explicitar conflitos entre objetivos.
6. Só então explicar classes de investimento adequadas ao estudo, sempre com riscos, custos, tributação a confirmar e ausência de garantia de retorno.
7. Criar plano de ação em etapas pequenas, indicadores e data de revisão. Toda automação ou transação fica como proposta até autorização e execução humana.
8. Quando houver IRPF, dívida complexa, produto financeiro específico ou mudança regulatória, consultar fonte oficial atual e marcar necessidade de contador/advogado/profissional autorizado.

## Saída

- panorama com data e premissas;
- orçamento e fluxo de caixa;
- inventário de dívidas e cenários comparáveis;
- objetivos priorizados e reserva por risco;
- plano de ação e revisão;
- fontes oficiais e pontos para especialista.

## Gate

- totais fecham ou divergências aparecem;
- juros, prazos e cenários mostram fórmula/premissas;
- nenhuma recomendação ignora liquidez, objetivo ou risco;
- dado sensível desnecessário não foi solicitado nem exposto;
- proposta está separada de transação executada;
- os casos de [evals.md](references/evals.md) foram considerados.

Consulte [sources.md](references/sources.md) e revalide regras tributárias/regulatórias pela data aplicável.
