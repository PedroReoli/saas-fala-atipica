# S10 · Institution

[Quadro](README.md) · [Etapa anterior](09-pro.md) · [Próxima etapa](11-site.md) · [Guia relacionado](../.docs/data.md)

**Objetivo** — Gerir grupos e consultar indicadores sem revelar prontuários ou outros clientes.

**Depende de** — S05, S06, S09 e política de agregação aprovada.

**Skills sugeridas** — `modelar-db`, `auth-seguranca`, `lgpd`, `frontend-design`, `testar`. Conferir o [roteador](../.agents/SKILLS-ROUTER.json) e abrir apenas as pertinentes à tarefa.

## Por onde começar

O módulo ainda não possui aplicação. Ler a [visão histórica](../.old-archives/mvp/docs/%5BINSTITUCIONAL%5D-VisaoGeral.md). A proposta inicial é uma aplicação web em `Apps/Institution` com identidade compartilhada e escopo próprio. Registrar a escolha final antes de criar o pacote.

## Ordem de execução

- [ ] **S10.1** · Validar tarefas de coordenação em uma escola e uma clínica. Definir papéis, troca de instituição, vínculo de equipe e ciclo de vida dos grupos.
- [ ] **S10.2** · Modelar instituições, membros, grupos, períodos e matrículas. Restringir chaves e consultas ao contexto da instituição. Uma criança em mais de um grupo não deve inflar o total de pessoas.
- [ ] **S10.3** · Implementar criação de grupo, convite, associação autorizada, saída e revogação. Diferenciar observação institucional de anotação clínica privada.
- [ ] **S10.4** · Construir painel de atividade e adesão com período, filtros, origem, população e definição da métrica. Aplicar regras de supressão a consultas, comparações e exportações.
- [ ] **S10.5** · Integrar builds, operação, auditoria e suporte ao menu. Testar segregação de duas organizações. Deixar cobrança e licenças para decisão comercial própria.

## Aceite verificável

| Cenário | Resultado a demonstrar |
| --- | --- |
| Dois clientes | Sair de uma organização e abrir outra não reaproveita lista, arquivo, cache ou canal do contexto anterior |
| Grupo pequeno | Filtro, combinação ou exportação que permita identificação é restrito conforme política aprovada |
| Coordenação | Cria grupo, acompanha atividade agregada e não recebe notas clínicas nem campos individuais desnecessários |

## Se houver falha

Se houver dúvida sobre isolamento ou identificação indireta, suspender o relatório e seus downloads, preservar trilha de acesso e revisar a regra antes de reabrir.

**Revisão sugerida** — Coordenação piloto, segurança e privacidade.

## Registro da execução

Usar o [modelo de evidência](README.md#registro-de-evidência). Sem evidência de execução desta etapa.

### Decisão anterior à criação do pacote

Aplicação web independente em Apps/Institution, com React e Vite como o Pro. Reutilizar controles, identidade e transporte HTTP. A coordenação precisa de contexto explícito por organização sem acesso clínico. Testar com escola e clínica sintéticas. A política de agregação a seguir é uma hipótese restrita ao ambiente de desenvolvimento. Não há autorização para dados reais, faturamento ou exportação.
