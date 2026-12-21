# S03 · Documentação e backlog

[Quadro](README.md) · [Etapa anterior](02-foundation.md) · [Próxima etapa](04-operations.md) · [Guia relacionado](../.docs/README.md)

**Objetivo** — Permitir que outra pessoa encontre a próxima tarefa, execute o projeto e reconheça uma limitação.

**Depende de** — S01 e S02 para validar o material já escrito.

**Skills sugeridas** — `documentacao-checklists`, `planejamento-sprint`. Conferir o [roteador](../.agents/SKILLS-ROUTER.json) e abrir apenas as pertinentes à tarefa.

## Por onde começar

Começar pelo [README](../README.md) e percorrer o [índice técnico](../.docs/README.md) como alguém que acabou de clonar o repositório. O material antigo está no [acervo](../.old-archives/README.md).

## Ordem de execução

- [x] **S03.1** · Conferir cada comando documentado com o manifest e os resultados da S01. Corrigir caminhos, versão compatível, porta e saída quando houver evidência.
- [x] **S03.2** · Confrontar regras do produto com telas e contratos atuais. Manter decisões pendentes explícitas e preservar requisitos úteis da documentação acadêmica.
- [x] **S03.3** · Separar instruções vigentes, histórico e propostas. Verificar guias auxiliares de assets e exemplos. Adicionar links em vez de repetir procedimentos.
- [ ] **S03.4** · Pedir a um segundo operador que encontre o projeto, inicie um pacote e localize a próxima tarefa sem orientação oral. Anotar onde parou.
- [x] **S03.5** · Conferir o TODO e as fichas. Remover percentuais sem evidência da comunicação de produto. Registrar decisões relevantes e suas condições de revisão.

## Aceite verificável

| Cenário | Resultado a demonstrar |
| --- | --- |
| Navegação | Links locais vigentes resolvem no clone Linux, inclusive maiúsculas e minúsculas |
| Operador novo | Executa a tarefa do roteiro ou registra exatamente a lacuna que impediu a execução |
| Rastreabilidade | Uma regra, um comando e uma pendência têm cada qual uma fonte definida e acessível |

## Se houver falha

Se faltar contexto, reabrir o arquivo histórico correspondente e conferir a implementação. Manter a instrução como pendente de validação até reproduzir o resultado.

**Revisão sugerida** — Maia como operador convidado e uma pessoa responsável pelo produto.

## Registro da execução

### 20/12/2026 · EM VALIDAÇÃO

Codex aplicou `documentacao-checklists` ao roteiro de primeiro uso e `subagentes` à revisão dos contratos, links e segundo operador automatizado. Em b87564c, um clone Linux com espaços no caminho seguiu o README. Instalação da API com dev retornou 0. O npm apontou 16 vulnerabilidades, uma crítica, para triagem na S05. Com PORT=18301, health, Swagger e JSON responderam 200, seis testes passaram e o agente localizou a S03 pelo TODO. SIGINT liberou a porta. Git limpo. Falta convidar um operador humano.

Em bed0727, `node scripts/checks/check-docs.mjs` conferiu 35 guias, 330 links locais, 10 âncoras e 41 comandos npm, sem falhas após corrigir a referência de Adivinha. Cinco erros introduzidos em cópia de teste geraram saída 1. Escopo limitado a links em linha, títulos ATX e comandos da raiz ou com --prefix. Conferir a [arquitetura](../.docs/engineering/architecture.md) para contratos e o [produto](../.docs/product/product.md) para decisões abertas.

Removidas barras e porcentagens de andamento da home e de /aplicacoes/. TypeScript do site passou na cópia da S01 com os dois arquivos novos. A validação visual da reformulação e a falha na exportação permanecem para S11. Reverter o commit específico se surgir regressão.

## Reorganização local após o PR 1

Os 38 guias passaram a sete seções com índice local, navegação de retorno e sumário nas páginas com cinco ou mais seções. Os índices de Apps, scripts e deploy complementam a entrada do repositório. O validador exige a inclusão dos guias no índice correspondente. Um arquivo temporário sem link gerou a falha esperada. Na primeira execução, o exemplo do inventário colocou --silent na posição que o verificador interpreta como nome de script. O comando corrigido gerou os nove projetos. A verificação final cobriu 85 guias, 1.395 links, 121 referências a seções e 143 comandos npm. O resultado se limita a referências locais. Favoritos externos com os caminhos anteriores precisam ser atualizados.

A conferência de navegação partiu dos índices e alcançou as 46 páginas da documentação, os 55 arquivos de código e índices de scripts, os sete guias de aplicativos e as quatro áreas de infraestrutura. A entrada do acervo passou a integrar a verificação após a correção de sete links antigos. Os arquivos históricos do MVP permanecem intactos. A inserção temporária de um guia e de um script ausentes dos índices falhou como esperado. Após removê-los, os 31 testes de repositório passaram.
