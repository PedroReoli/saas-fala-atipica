---
name: site-negocio-local
description: Planeja, constrói e audita sites de negócios locais com oferta, confiança, contato, acessibilidade, SEO local e medição coerentes com a operação real. Use para empresa com loja física ou área de atendimento; não use para manipular avaliações, criar localizações falsas ou prometer ranking no Google.
license: Proprietary
metadata:
  tipo: skill
  nome-exibicao: Site para Negócio Local
  aliases: site-negocio-local, /site-negocio-local, site local, site para comércio local
  tags: skill, frontend, negocio-local, seo-local, conversao, reolios
  camada: 3_folha
  dominio: tecnologia
  categoria: frontend
  subtipo: skill
  hierarquia: "4"
  hub-pai: "[[hubs/skills/Skills - Frontend]]"
---

# Site para Negócio Local

O site deve representar a operação real e transformar intenção local em uma ação possível: ligar, pedir orçamento, agendar, visitar ou comprar.

## Fronteiras

Esta skill orquestra `frontend-design`, `copy-vendas`, `auditoria-site`, `seo-tecnico`, `seo`, `cro` e `termos-privacidade`. Use as skills especializadas quando o pedido cobrir somente uma dessas áreas.

## Intake operacional

Confirme nome oficial, categoria, serviços/produtos, diferenciais comprováveis, endereço ou área atendida, horários, canais de contato, acessibilidade física quando informada, formas de atendimento, preços que podem ser publicados, licenças/registro aplicáveis e responsável pelas informações.

Não invente endereço, unidade, equipe, certificação, avaliação, foto, disponibilidade ou cobertura geográfica.

## Arquitetura mínima por intenção

1. **Entender:** home com categoria, público, local/área e proposta específica.
2. **Escolher:** páginas reais de serviço/produto com processo, limitações, prova e perguntas frequentes.
3. **Confiar:** sobre, equipe autorizada, documentos relevantes, políticas, fotos próprias/licenciadas e avaliações verificáveis.
4. **Agir:** contato, rota, telefone, WhatsApp, agendamento ou orçamento com expectativa do próximo passo.
5. **Localizar:** endereço/área, horários, referência, estacionamento/acessibilidade quando confirmados e consistência com o perfil oficial.

Crie páginas por cidade/bairro somente quando houver operação, conteúdo e diferença reais. Não gerar doorway pages trocando apenas o nome da localidade.

## Procedimento

1. Montar matriz `intenção → página → prova → CTA → métrica`.
2. Definir jornada mobile-first e ação principal por página.
3. Redigir copy com detalhes operacionais reais, evitando “melhor da cidade” sem prova.
4. Implementar contato acionável, estados de formulário, consentimento e prevenção de spam conforme stack.
5. Aplicar SEO técnico, entidade/local business schema quando correspondente ao conteúdo visível e consistência de nome/endereço/telefone.
6. Integrar Business Profile somente com dados reais e segundo políticas da plataforma; não criar ou editar perfil sem autorização.
7. Validar acessibilidade, performance, analytics consentidos e eventos de conversão final.
8. Testar chamada, rota, formulário, WhatsApp e agendamento sem concluir ações externas não autorizadas.

## Saída

- briefing factual e lacunas;
- sitemap por intenção;
- matriz página/prova/CTA;
- requisitos de conteúdo e ativos;
- plano técnico e de medição;
- checklist de consistência local;
- critérios de aceite e manutenção.

## Gate

- toda localização e categoria corresponde à operação real;
- contato, horário e área estão consistentes nas páginas relevantes;
- prova social possui origem e autorização;
- CTA revela canal e próximo passo;
- dados pessoais coletados têm necessidade e tratamento definidos;
- SEO local não depende de spam, páginas falsas ou reviews incentivadas de modo enganoso;
- nenhum ranking ou aumento de leads foi prometido.

Consulte [evals.md](references/evals.md) e [sources.md](references/sources.md). Conformidade e performance exigem validação no ambiente real.
