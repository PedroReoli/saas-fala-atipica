# S10 · Institution

[Quadro](README.md) · [Etapa anterior](09-pro.md) · [Próxima etapa](11-site.md) · [Guia relacionado](../.docs/data.md)

**Objetivo** — Gerir grupos e consultar indicadores sem revelar prontuários ou outros clientes.

**Depende de** — S05, S06, S09 e política de agregação aprovada.

**Skills sugeridas** — `modelar-db`, `auth-seguranca`, `lgpd`, `frontend-design`, `testar`. Conferir o [roteador](../.agents/SKILLS-ROUTER.json) e abrir apenas as pertinentes à tarefa.

## Por onde começar

O módulo ainda não possui aplicação. Ler a [visão histórica](../.old-archives/mvp/docs/%5BINSTITUCIONAL%5D-VisaoGeral.md). A proposta inicial é uma aplicação web em `Apps/Institution` com identidade compartilhada e escopo próprio. Registrar a escolha final antes de criar o pacote.

## Ordem de execução

- [ ] **S10.1** · Validar tarefas de coordenação em uma escola e uma clínica. Definir papéis, troca de instituição, vínculo de equipe e ciclo de vida dos grupos.
- [x] **S10.2** · Modelar instituições, membros, grupos, períodos e matrículas. Restringir chaves e consultas ao contexto da instituição. Uma criança em mais de um grupo não deve inflar o total de pessoas.
- [x] **S10.3** · Implementar criação de grupo, convite, associação autorizada, saída e revogação. Diferenciar observação institucional de anotação clínica privada.
- [x] **S10.4** · Construir painel de atividade e adesão com período, filtros, origem, população e definição da métrica. Aplicar regras de supressão a consultas, comparações e exportações.
- [x] **S10.5** · Integrar builds, operação, auditoria e suporte ao menu. Testar segregação de duas organizações. Deixar cobrança e licenças para decisão comercial própria.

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


### Decisão anterior à criação do pacote

Aplicação web independente em Apps/Institution, com React e Vite como o Pro. Reutilizar controles, identidade e transporte HTTP. A coordenação precisa de contexto explícito por organização sem acesso clínico. Testar com escola e clínica sintéticas. A política de agregação a seguir é uma hipótese restrita ao ambiente de desenvolvimento. Não há autorização para dados reais, faturamento ou exportação.

### Execução em validação

Aplicadas subagentes, modelar-db, auth-seguranca, frontend-design e testar. O [módulo web](../Apps/Institution/README.md) e a [política experimental](../.docs/data.md) cobrem organização, titular, coordenação, profissional, grupo ou turma, autorização e revogação pela família. Observação individual e cobrança ficam fora do módulo. Sem autorização específica apenas a supressão é visível. Faixas sintéticas mensais congeladas, sem recortes combináveis. O filtro de tempo só permite mês UTC encerrado.

- API com 45 testes aprovados. Duas organizações, recusa de acesso clínico e cruzado, dupla tentativa de aceite, recuperação após erro simulado no banco, arquivamento, remoção, deduplicação e supressão. Verificados exemplos, autorizações e respostas do OpenAPI. Restauração de teste invalidou convites institucionais pendentes, além de sessões e convites familiares.
- Três testes do cliente passaram. ESLint primeiro apontou componente sem exportação no ponto de entrada. Após separar App e inicialização, lint e build web dev passaram. Mesma configuração da S07 e `node scripts/browser/institution.cjs <pasta-payload>` testaram em Chromium a criação de turma, convite, prévia, matrícula e saída pela família, troca de equipe com a mesma conta, isolamento entre escola e clínica e largura de 320 px.
- O menu detectou o pacote e produziu o artefato. O seed de base vazia cria duas instituições sintéticas. A validação por escola e clínica reais, avaliação de privacidade, suporte de produção e critérios comerciais continuam pendentes. Próximo passo é retratar as jornadas verificadas no site.

### 20/12/2026 · Portal do patrocinador

O [portal](../Apps/Institution/src/SponsorPortal.tsx) usa a conta de gestão. Receber um boletim não cria matrícula ou vínculo com instituição. A publicação manual trimestral é limitada a tema e contagens de materiais e oficinas. São entregas declaradas, sem inferência clínica. Confirmar o destinatário por canal privado. Testes de API, cinco testes institucionais, lint, tipos, build e roteiros de Admin e Institution passaram, incluindo retirada, isolamento entre contas, 320 px e reversão em falha da auditoria.
