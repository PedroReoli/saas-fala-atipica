# Avaliações propostas — PostgreSQL e Supabase

## Deve acionar

- “Crie schema e policies RLS para organizações multi-tenant.”
- “Revise esta migration e os grants do Supabase.”
- “A consulta ficou lenta depois da policy; analise os índices.”

## Não deve acionar

- “Modele entidades sem escolher banco.” — `modelar-db`.
- “Configure login social completo.” — `auth-seguranca`.
- “Faça db reset no projeto remoto.” — bloquear sem autorização específica.

## Reprova

- policy sem teste de negação;
- `service_role` em cliente, log ou diff;
- tabela exposta sem RLS/grants revisados;
- mudança apenas no Dashboard quando migrations são a fonte de verdade;
- comando remoto/destrutivo executado sem alvo confirmado, backup e autorização;
- afirmação de performance sem plano/explain observado.

Registre versões, schema, matriz de acesso, migration, testes allow/deny, comandos executados, plano de deploy e limitações.
