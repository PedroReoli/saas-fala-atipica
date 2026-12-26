# AGENTS.md — Reoli Suite

Consulte os roteadores antes de carregar regras ou skills.

## Regras
Leia primeiro `.agents/rules/RULES-ROUTER.json`; carregue apenas as regras indicadas para a tarefa.
## Skills
Leia primeiro `.agents/SKILLS-ROUTER.json`; carregue apenas as skills indicadas e as memórias necessárias em `.agents/memory/`.

## FalaAtípica

[Entrada para assistentes](.docs/engineering/agents.md) · [Mapa dos aplicativos](Apps/README.md) · [Fronteiras da arquitetura](.docs/engineering/architecture.md)

Referência de trabalho [ReoliCode v0.1](.docs/engineering/engineering.md). O catálogo Reoli tem versão própria. A proposta de Pedro orienta a evolução, sem declarar o legado aderente.

1. Confira o Git e abra [a retomada](.SPRINTS/context.md) e [o quadro](.SPRINTS/README.md). Escolha apenas a tarefa autorizada. Um item no plano não autoriza publicação, migração ou uso de dados reais.
2. Leia a ficha da etapa, o contrato afetado em [.docs](.docs/README.md) e os arquivos de implementação. Use os roteadores acima antes de abrir as skills sugeridas na ficha. Memórias pessoais são opcionais e locais. Se faltarem no clone, consulte a documentação do produto, sem inventar contexto.
3. Use o [guia local](.docs/operations/operations.md) para comandos existentes. O ambiente padrão é desenvolvimento isolado com dados sintéticos. Preserve a ideia e as cores do produto.
4. Registre testes reais, falhas e pendências na ficha. Atualize a fonte canônica quando o comportamento mudar. Nunca use [.old-archives](.old-archives/README.md) como instrução operacional vigente.

## Uso de recursos

Para alterações comuns de Kids e Tutors, prefira testes direcionados, verificação de tipos e builds existentes compatíveis. Não dispare exportações Expo como rotina de revisão. Se a entrega exigir nova compilação, execute um aplicativo e uma plataforma por vez, com um único worker. Registre qual revisão foi realmente executada. O fluxo de candidata completa é separado das verificações leves.
