---
name: local-seo-gbp
description: Audita e planeja presença local no Google Business Profile, citações, avaliações e páginas locais com dados reais e políticas oficiais. Use para GBP, Maps e SEO local; não use para criar localizações falsas, manipular reviews, prometer ranking ou editar perfis sem autorização.
license: Proprietary
metadata:
  tipo: skill
  nome-exibicao: SEO Local e Google Business Profile
  aliases: local-seo-gbp, /local-seo-gbp, seo local, google business profile, perfil da empresa
  tags: skill, seo, local, gbp, maps, reviews, reolios
  camada: 3_folha
  dominio: marketing
  categoria: seo
  subtipo: skill
  hierarquia: "4"
  hub-pai: "[[hubs/skills/Skills - SEO]]"
---

# SEO Local e Google Business Profile

Transforme a operação local real em informação consistente e útil para descoberta, decisão e contato. Visibilidade é consequência a medir, não promessa.

## Fronteiras

- Use `site-negocio-local` para arquitetura, implementação e conversão do site inteiro.
- Use `seo` para estratégia orgânica ampla e `seo-tecnico` para rastreamento, indexação e schema.
- Use `responder-avaliacoes` para redigir respostas individuais.
- Esta skill não cria, reivindica, edita, suspende, remove ou publica em perfis sem autorização explícita e acesso confirmado.

## Entrada mínima

Nome usado no mundo real, categoria principal, endereço ou área atendida, horários, telefone, site, serviços, unidades, evidências da operação, perfil existente e objetivo. Marque cada dado como `confirmado`, `divergente`, `ausente` ou `não verificável`.

## Procedimento

1. Confirmar elegibilidade: atendimento presencial no local ou deslocamento real até clientes. Não criar perfil virtual, endereço de fachada ou unidade sem equipe/operação.
2. Auditar consistência de nome, endereço/área, telefone, URL, horário e categoria entre GBP, site e citações prioritárias.
3. Escolher a categoria principal mais específica que descreva o núcleo do negócio e apenas categorias adicionais realmente oferecidas.
4. Inventariar atributos, serviços, produtos, fotos, perguntas, posts e links que podem ser comprovados; não preencher lacunas por inferência.
5. Mapear intenção local por serviço e região. Criar página local somente quando operação, conteúdo, prova e utilidade diferirem de verdade.
6. Planejar solicitação de avaliações para clientes reais sem incentivo, filtro de satisfação, roteiro de nota ou bloqueio de feedback negativo.
7. Classificar citações por relevância, autoridade e capacidade de correção; evitar distribuição em massa sem controle de qualidade.
8. Definir métricas com janela comparável: impressões, termos, ações no perfil, rota, chamada, clique, lead e conversão confirmada. Não atribuir causalidade sem desenho de medição.

## Saída

- inventário factual e divergências;
- matriz `entidade → campo → fonte → estado → correção`;
- backlog priorizado por risco e impacto;
- plano de reviews, citações, páginas e medição;
- ações externas separadas entre `propostas`, `autorizadas`, `executadas` e `verificadas`.

## Guardrails

- um perfil por negócio, salvo exceções reais previstas pela política;
- representação idêntica à marca reconhecida no mundo real;
- nenhuma keyword adicionada artificialmente ao nome;
- nenhuma review comprada, incentivada, seletivamente solicitada ou escrita pela empresa como cliente;
- nenhuma foto, endereço, horário, categoria ou resultado inventado;
- nenhuma edição externa sem preview, autorização e plano de reversão.

## Gate

- cada recomendação aponta para dado observado, política oficial ou hipótese marcada;
- divergências críticas de identidade e contato aparecem antes de otimizações cosméticas;
- páginas locais não são doorway pages;
- o plano diferencia rank, ação no perfil, lead e venda;
- os casos de [evals.md](references/evals.md) foram considerados.

Consulte [sources.md](references/sources.md). Políticas e interfaces do Google mudam; revalide a versão vigente antes de executar.
