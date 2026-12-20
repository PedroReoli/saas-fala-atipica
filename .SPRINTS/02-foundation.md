# S02 · Repositório e ReoliCode

[Quadro](README.md) · [Etapa anterior](01-baseline.md) · [Próxima etapa](03-documentation.md) · [Guia relacionado](../.docs/engineering.md)

**Objetivo** — Preparar um clone limpo com regras consistentes e configuração privada separada.

**Depende de** — S01 e inventário de arquivos.

**Skills sugeridas** — `code-architecture-auditor`, `security`, `github-pro`. Conferir o [roteador](../.agents/SKILLS-ROUTER.json) e abrir apenas as pertinentes à tarefa.

## Por onde começar

Comparar o [padrão de engenharia](../.docs/engineering.md) com as regras instaladas. O repositório era público na revisão. Conferir a visibilidade novamente antes de publicar.

## Ordem de execução

- [ ] **S02.1** · Revisar os oito arquivos extensos. Anotar para cada um fronteiras, consumidores, testes necessários e justificativa de eventual permanência. Resolver a diferença sobre as 750 linhas.
- [ ] **S02.2** · Mapear artefatos rastreados fora de Apps, a pasta de logs aninhada e a diferença entre site e Apps/site. Identificar consumidores antes de propor remoção.
- [ ] **S02.3** · Verificar se .privado, memórias, tokens e configurações reais ficam fora de commits. Definir os campos locais necessários e fornecer apenas modelos fictícios. Não replicar o perfil pessoal para a VPS.
- [ ] **S02.4** · Revisar histórico de .env e logs sem imprimir valores. Classificar dados, comunicar exposição se confirmada e planejar rotação ou tratamento do histórico separadamente.
- [ ] **S02.5** · Testar os roteadores e arquivos de skills em clone Linux e Windows. Listar exceções locais, regras de commit e como preservar alterações de terceiros.

## Aceite verificável

| Cenário | Resultado a demonstrar |
| --- | --- |
| Clone sem perfil | Leitura das regras e seleção de skills funcionam sem dados pessoais |
| Arquivo local novo | Diretórios privados e arquivos de ambiente reais permanecem fora de git status. Exemplos autorizados aparecem |
| Arquivo já rastreado | Inventário identifica cada item, destino proposto e responsável. Uma regra de ignore sozinha não encerra o caso |

## Se houver falha

Interromper a publicação do conteúdo afetado se houver dados privados. Tratar eventual rotação e reescrita de histórico como operações próprias, com autorização e impacto documentados.

**Revisão sugerida** — Manutenção do repositório e responsável pela segurança.

## Registro da execução

Usar o [modelo de evidência](README.md#registro-de-evidência). Catálogo versionado e exclusões locais preparadas. A revisão dos artefatos históricos continua pendente.
