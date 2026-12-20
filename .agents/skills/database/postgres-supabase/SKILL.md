---
name: postgres-supabase
description: Projeta e revisa bancos PostgreSQL no Supabase com migrations, RLS, grants, índices, funções, tipos e ambientes reproduzíveis. Use para schema, policies, performance e Edge Functions ligadas ao banco; não use para executar mudança remota, expor service role ou tratar RLS como substituto de modelagem e autorização.
license: Proprietary
metadata:
  tipo: skill
  nome-exibicao: PostgreSQL e Supabase
  aliases: postgres-supabase, /postgres-supabase, supabase, supabase rls
  tags: skill, database, postgres, supabase, rls, migrations, reolios
  camada: 3_folha
  dominio: tecnologia
  categoria: database
  subtipo: skill
  hierarquia: "4"
  hub-pai: "[[hubs/skills/Skills - Dev Eng]]"
---

# PostgreSQL e Supabase

Trate o Supabase como PostgreSQL operável por código, com autorização explícita e ambientes reproduzíveis.

## Fronteiras

- Use `modelar-db` para modelagem agnóstica de fornecedor.
- Use `auth-seguranca` para desenho completo de identidade e sessão.
- Use `deploy`/`ci-cd` para pipeline geral.
- Esta skill cobre decisões e artefatos específicos de PostgreSQL/Supabase.

## Contexto mínimo

Versões de PostgreSQL, Supabase CLI e clientes; schema atual; atores e operações; dados sensíveis; volumes/consultas; ambientes; política de migrations; integrações e acesso disponível. Nunca peça ou registre `service_role`, senha ou token se a tarefa não exigir uso autorizado.

## Procedimento

1. Modelar entidades, invariantes, chaves, nullability, timestamps e lifecycle antes de criar policies.
2. Definir matriz `ator × operação × recurso × condição` para `anon`, `authenticated`, serviço e papéis próprios.
3. Criar migration versionada para schema, constraints, grants, RLS, policies, índices e funções relacionadas.
4. Habilitar RLS em toda tabela exposta e revisar grants por operação; policy não revoga privilégio já concedido.
5. Escrever policies separando `USING` e `WITH CHECK`; cobrir allow e deny para `select`, `insert`, `update` e `delete` aplicáveis.
6. Indexar colunas usadas por foreign keys, filtros frequentes e predicates de RLS com base em consultas reais; validar com `EXPLAIN (ANALYZE, BUFFERS)` somente em ambiente seguro.
7. Escolher database function para operação próxima dos dados e Edge Function para integração/HTTP/orquestração, verificando owner, `search_path`, secrets e autenticação.
8. Gerar tipos a partir do schema quando a stack usar clientes tipados e revisar mudanças incompatíveis.
9. Recriar ambiente local do zero, aplicar seed não sensível e executar testes de banco/RLS antes de propor push.
10. Planejar deploy, compatibilidade e rollback/roll-forward. Alterações destrutivas ou remotas exigem autorização específica e backup/estratégia apropriada.

## Regras críticas

- chave pública/anon pode estar no cliente; `service_role` e segredos permanecem apenas em ambiente servidor autorizado;
- `raw_user_meta_data` controlável pelo usuário não deve conceder autorização por si só;
- views, funções `security definer` e owners que bypassam RLS exigem revisão explícita;
- mudanças diretas no Dashboard não substituem migration quando o projeto usa schema versionado;
- nunca rodar `db reset --linked`, `db push`, migration repair ou operação remota destrutiva sem alvo confirmado e autorização;
- backup existente não prova restauração: registre teste ou limitação.

## Saída

- decisões de modelagem e matriz de acesso;
- migrations e policies propostas/escritas;
- consultas/índices e evidência de performance disponível;
- plano de testes local, deploy e recuperação;
- versões, comandos realmente executados e limitações.

## Gate

- migrations reaplicam do zero em ambiente descartável;
- cada policy possui teste positivo e negativo por papel relevante;
- grants, RLS, functions e views foram revisados juntos;
- nenhum segredo aparece em código, diff, log ou mensagem;
- mudança incompatível tem estratégia de transição;
- execução remota não é alegada sem confirmação da plataforma.

Consulte [evals.md](references/evals.md) e [sources.md](references/sources.md) antes de implementar. Documentação mutável deve ser revalidada para a versão usada.
