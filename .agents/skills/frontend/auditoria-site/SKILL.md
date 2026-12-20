---
name: auditoria-site
description: Audita sites reais em SEO técnico, performance, conteúdo, credibilidade, conversão, acessibilidade e dados estruturados, produzindo evidências e prioridades. Use para auditoria completa de URL ou pré-lançamento; não use para pentest, simples criação visual ou para prometer conformidade sem navegação e medições reais.
license: Proprietary
metadata:
  tipo: skill
  nome-exibicao: Auditoria técnica e comercial de sites
  aliases: auditoria-site, /auditoria-site, site audit, auditar site
  tags: skill, frontend, seo, performance, acessibilidade, cro
  categoria: frontend
  adaptado-em: "2026-10-20"
---

# Auditoria técnica e comercial de sites

Audite o que o servidor, o navegador e o usuário realmente recebem. Não substitua evidência por aparência, Lighthouse isolado ou texto promocional.

## Quando usar

- auditoria completa de uma URL, domínio, landing page ou site antes do lançamento;
- diagnóstico conjunto de indexação, velocidade, acessibilidade, confiança e conversão;
- validação de correções com comparação antes/depois.

## Quando não usar

- pentest, exploração de vulnerabilidades ou revisão de autenticação: use `audit`/`security`;
- somente SEO técnico: use `seo-tecnico`;
- somente performance: use `otimizar` ou `react-performance`;
- criação/redesign sem diagnóstico: use `frontend-design`;
- conformidade legal definitiva: encaminhe a revisão jurídica apropriada.

## Contexto mínimo

URL e ambiente autorizados, público/objetivo comercial, páginas prioritárias, mercado/idioma, dispositivos, acesso disponível (HTTP, navegador, Search Console/analytics quando fornecido) e restrições de teste.

## Procedimento

1. Registre data, ambiente, user agent, viewport e ferramentas. Separe produção, homologação e análise apenas de código.
2. Monte amostra: home, páginas de serviço/produto, contato/conversão, uma página profunda e uma URL inexistente.
3. Faça a inspeção HTTP sem JavaScript: status, redirecionamentos, canonicals, HTML inicial, `robots.txt`, sitemap, cache e cabeçalhos.
4. Navegue em desktop e 320–390 px: console, rede, hidratação, CTA no primeiro viewport, contato, overflow, teclado e movimento reduzido.
5. Meça performance com condições declaradas; identifique LCP/CLS/INP e peso por tipo. Não transforme um único teste de laboratório em dado de campo.
6. Revise conteúdo e credibilidade: claims numéricos, fontes, registro empresarial/regulatório quando aplicável, idioma, resíduos de template e profundidade das páginas.
7. Revise conversão: proposta de valor, CTA contextual, mensagem pré-preenchida quando pertinente, contato acionável, prova social verificável e ausência de dark patterns.
8. Revise acessibilidade WCAG 2.2 AA no escopo: contraste, nomes acessíveis, labels, títulos de iframe, headings, foco, teclado, reflow e zoom.
9. Valide JSON-LD contra entidade e conteúdo visível. Marcação presente não prova elegibilidade em resultados ricos.
10. Classifique cada achado por severidade, impacto, evidência, reprodução, recomendação e critério de reteste conforme [report-schema.md](references/report-schema.md).

### Varredura de interface

Além dos eixos técnicos, percorra cada página da amostra nestes grupos:

- **interação:** alvo clicável, feedback imediato, foco visível, teclado, escape, prevenção de clique duplo e estado disabled;
- **formulários:** label, autocomplete, tipo de input, validação contextual, preservação de dados, erro acionável e confirmação;
- **layout:** reflow, zoom, safe areas, conteúdo longo, idioma, tabelas, modais e sobreposição de elementos fixos;
- **conteúdo e copy:** headings informativos, labels específicos, CTA coerente com o destino, ausência de texto placeholder e claims comprováveis;
- **movimento:** `prefers-reduced-motion`, animações interrompíveis, ausência de layout shift e movimento com função clara;
- **performance percebida:** prioridade do conteúdo principal, feedback de carregamento, imagens dimensionadas e ausência de trabalho invisível bloqueando a tarefa;
- **higiene de build e assets:** ausência de `<svg>` inline improvisados/quebrados no lugar de ícones do design system, imagens externas em `<canvas>` sem `crossOrigin="anonymous"`, placeholders residuais ou props sem fallback causando erro de renderização.

Não marque uma regra como falha apenas porque ela aparece em um checklist externo. Reproduza o problema na página e registre seu efeito no usuário.

Carregue [checklist.md](references/checklist.md) durante a inspeção e [sources.md](references/sources.md) antes de sustentar requisitos externos.

## Regras de evidência

- “Confirmado” exige URL/arquivo, observação reproduzível e captura ou saída correspondente.
- “Provável” exige hipótese e passo de confirmação; não conte como defeito comprovado.
- Registre status final da cadeia de redirects, não apenas a primeira resposta.
- Para conteúdo inicial, compare resposta HTTP e DOM renderizado; não confunda hidratação com HTML entregue.
- Claims legais, regulatórios e de acessibilidade recebem ressalva de escopo; a skill não emite certificação.
- Não envie formulários, mensagens, compras, scans agressivos ou mudanças externas sem autorização específica.

## Saída obrigatória

1. resumo executivo de até 10 linhas;
2. escopo e limitações;
3. tabela de achados priorizados;
4. quick wins e correções estruturais;
5. checklist executado/não executado;
6. evidências e comandos/ferramentas usados;
7. plano de reteste.

## Critério de aceite

- a amostra inclui URL inexistente e pelo menos um caminho de conversão;
- cada achado diferencia observado, inferido e não testado;
- severidade considera impacto e alcance, não preferência estética;
- números de performance trazem condição e fonte;
- recomendações têm critério verificável de reteste;
- itens não executados permanecem explícitos;
- nenhuma afirmação de conformidade, indexação, ganho ou correção é feita sem evidência.

## Avaliação comportamental

Execute os casos de [evals.md](references/evals.md). A existência deles não significa homologação; registre modelo, versão, ferramentas, data, saída e decisão por critério.

Use também os [casos de roteamento entre skills vizinhas](../../_shared/evaluations/routing-collisions-v1.md) para separar auditoria completa de SEO, performance, CRO ou design isolados.
