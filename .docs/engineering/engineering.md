# Engenharia · referência ReoliCode v0.1

[Documentação](../README.md) / [Engenharia e arquitetura](README.md)

[AGENTS.md](../../AGENTS.md) · [Quadro](../../.SPRINTS/README.md) · [Arquitetura](architecture.md) · [Verificação ReoliCode v0.1](reolicode.md)

O guia enviado por Pedro em 20/12/2026 orienta a evolução. A suíte local e a proposta geral têm versões independentes. Este guia registra as escolhas locais e os pontos ainda em revisão.

## Ao iniciar uma tarefa

1. Ler as instruções do repositório. Conferir `git status --short --branch` e a revisão atual. Preservar trabalho alheio.
2. Consultar o [roteador de regras](../../.agents/rules/RULES-ROUTER.json), o [índice obrigatório](../../.agents/rules/README.md) e o [roteador de skills](../../.agents/SKILLS-ROUTER.json). A ficha da sprint indica skills por intenção. Abrir o `SKILL.md` correspondente antes de aplicá-lo. Usar referências pontuais quando forem necessárias.
3. Confirmar dependências, dados sintéticos, escopo autorizado, risco e resultado verificável. Se uma etapa for grande, selecionar uma jornada e concluir seu teste antes da próxima.
4. Conferir o código e o consumidor do contrato. Escrever a regressão de um defeito antes de corrigi-lo sempre que viável. Depois, executar as validações do pacote, revisar o diff e atualizar a documentação afetada.

### Uso das skills em outra máquina

O clone inclui o catálogo local, regras, licenças disponíveis e referências de origem. A pasta de memórias pessoais não acompanha o repositório. Não copie informações pessoais para preencher lacunas. Consulte o [catálogo externo](../../.agents/external-skills-catalog.json) e o [lock de skills](../../.agents/skills-lock.json) antes de considerar uma extensão. Skills experimentais externas só com solicitação explícita. A instalação de arquivos não prova que um assistente específico os carregou.

## Critérios locais

| Área | Aplicação no FalaAtípica |
| --- | --- |
| ARC | Separar domínio, interface e persistência por responsabilidade. Verificar as fronteiras e revisar os arquivos de 750 linhas ou mais |
| QUA | Manter TypeScript estrito onde já existe. Validar dados em execução e testar contratos, regressões, vínculos e recuperação |
| SEC | Isolar demonstração, minimizar dados e validar autorização no servidor. Seguir a [matriz proposta](../privacy/data.md) |
| OPS | Estados explícitos de erro, vazio e sincronização. Logs seguros, correlação e métricas comparáveis |
| UI | Preservar paleta, revisar acessibilidade e observar execução das tarefas por perfil |
| WFL | Conventional Commits em português, um assunto por commit. Revisar segredos, staged diff, evidências e autorização para cada publicação |
| DOC | README para começar, `.docs` para contratos, `.SPRINTS` para execução, TODO para a próxima ação e `.old-archives` para histórico |

A [regra instalada](../../.agents/rules/10-architecture/modularization.md) trata 750 linhas como máximo e a proposta v0.1 exige revisão de coesão. Aplicar o limite a arquivos novos e revisar coesão antes de ampliar os demais. Dos oito excedentes da [S02](../../.SPRINTS/02-foundation.md), apenas a automação de usabilidade permanece fora do acervo histórico. Manter essa automação congelada até separar suas responsabilidades com testes de regressão. A pasta `.SPRINTS` foi escolhida expressamente para o plano desta evolução. Evitar duplicá-lo em `.agent-docs`.

## Fechamento de uma entrega

- Registrar revisão, ambiente, comando, resultado e limitações. Guardar evidências sanitizadas por jornada e distinguir teste automático de validação humana.
- Conferir `git diff --check`, `git diff --cached --stat` e os trechos alterados. Revisar arquivos privados e quaisquer exemplos distribuídos.
- Atualizar a ficha e o quadro. Se uma checagem faltar, registrar a causa, o risco e quem pode resolvê-la. Pendência obrigatória impede declarar a etapa concluída.
- Exceções relevantes devem registrar regra, razão, impacto, responsável, decisão e condição de revisão. Nenhum agente pode autorizar a própria exceção crítica.
