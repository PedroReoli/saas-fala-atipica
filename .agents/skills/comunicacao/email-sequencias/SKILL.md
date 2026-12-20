---
name: email-sequencias
description: Planeja sequências de email de onboarding, nutrição, lançamento, lifecycle e reativação com gatilhos, segmentação, consentimento, supressão e medição. Use para estratégia e copy de jornadas; não use para email transacional isolado, compra de listas, spam ou disparo sem autorização.
license: Proprietary
metadata:
  tipo: skill
  nome-exibicao: Sequências de Email e Lifecycle
  aliases: email-sequencias, /email-sequencias, sequência de emails, lifecycle email, nurture
  tags: skill, comunicacao, email, lifecycle, marketing, lgpd, reolios
  camada: 3_folha
  dominio: operacao
  categoria: comunicacao
  subtipo: skill
  hierarquia: "4"
  hub-pai: "[[hubs/skills/Skills - Comunicacao]]"
---

# Sequências de Email e Lifecycle

Cada mensagem deve responder a um estado real do destinatário. Cadência não é uma sequência fixa aplicada a toda lista.

## Fronteiras

- Use `email` para infraestrutura e mensagens transacionais isoladas.
- Use `copy-textos`/`copy-vendas` para uma peça avulsa sem jornada.
- Use `lancamento-infoproduto` para orquestração completa de lançamento.
- Esta skill não importa listas, configura provedor, envia campanha ou altera automações sem autorização explícita.

## Intake

Objetivo, público, origem do contato, finalidade/base legal documentada, evento de entrada, estados possíveis, oferta, provas, frequência, plataforma, locale, política de supressão, métricas e restrições da marca.

## Procedimento

1. Definir uma jornada observável: segmento, evento de entrada, objetivo, evento de saída, exclusões e dono.
2. Desenhar estados, não apenas dias: novo lead, ativou, não ativou, comprou, cancelou, inativo, respondeu, bounced ou opt-out.
3. Mapear cada mensagem por `gatilho → trabalho do email → prova → CTA → próximo estado`. Não repetir a mesma oferta com assuntos diferentes.
4. Definir cadência pelo contexto e expectativa criada na captura; limitar pressão e interromper quando a pessoa converte, responde, sai ou muda de estado.
5. Redigir assunto, preheader, corpo e CTA com claims verificáveis, versão texto e identidade clara do remetente.
6. Aplicar segmentação somente com dados necessários e origem conhecida. Nunca inferir atributo sensível para persuasão.
7. Especificar opt-out acessível, lista de supressão, retenção e tratamento de bounce/complaint. Cancelamento deve impedir novos envios compatíveis com o pedido.
8. Planejar teste com hipótese, unidade, métrica primária, guardrail e janela. Abertura pode ser imprecisa; priorizar resposta, ativação, conversão confirmada, complaint e opt-out conforme objetivo.
9. Fazer QA de links, parâmetros, personalização, fallback, frequência, timezone e condições de saída antes de qualquer disparo autorizado.

## Saída

- mapa da jornada e segmentos;
- tabela da sequência com gatilhos e saídas;
- drafts completos;
- requisitos de consentimento, supressão e dados;
- plano de QA, experimento e métricas;
- separação entre `rascunho`, `configurado`, `enviado` e `medido`.

## Gate

- origem, finalidade e regra de saída estão documentadas;
- mensagens cessam após conversão/opt-out quando aplicável;
- nenhum claim, personalização ou urgência foi inventado;
- lista comprada ou coletada por scraping não foi usada;
- envio e resultado não são alegados sem ID/evento observado;
- os casos de [evals.md](references/evals.md) foram considerados.

Consulte [sources.md](references/sources.md). Base legal e configuração concreta exigem revisão pela organização responsável.
