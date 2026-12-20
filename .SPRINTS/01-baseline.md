# S01 · Diagnóstico reproduzível

[Quadro](README.md) · [Contexto](context.md) · [Próxima etapa](02-foundation.md) · [Guia relacionado](../.docs/operations.md)

**Objetivo** — Reproduzir o MVP e capturar falhas antes de alterar comportamento.

**Depende de** — Clone isolado de uma revisão identificada.

**Skills sugeridas** — `planejamento-sprint`, `code-architecture-auditor`, `testar`. Conferir o [roteador](../.agents/SKILLS-ROUTER.json) e abrir apenas as pertinentes à tarefa.

## Por onde começar

Ler o [diagnóstico estático](context.md) e os cinco manifests. Anotar sistema operacional, versões, SHA e mudanças locais. Trabalhar em cópia de teste sem credenciais de serviços externos.

## Ordem de execução

- [ ] **S01.1** · Confirmar caminhos e lockfiles com uma instalação limpa por pacote. Registrar a primeira divergência, sem corrigir dependências no meio da medição.
- [ ] **S01.2** · Executar os scripts disponíveis de lint, tipos, testes e build. Marcar comandos ausentes, bloqueados e placeholders separadamente. Conferir os diretórios de saída.
- [ ] **S01.3** · Abrir API, Pro, Kids, Tutors e site. Verificar health e o contrato Swagger gerado. Registrar telas em dispositivo pequeno e desktop sem enviar formulários.
- [ ] **S01.4** · Usar uma família sintética. Concluir uma rodada, conferir o progresso no Tutors e o histórico no Pro. Repetir com rede interrompida. Reabrir as notas após salvar.
- [ ] **S01.5** · Medir tempo até a primeira atividade, número de interações, erros e tamanho do build web. Criar casos de regressão reproduzíveis para as falhas identificadas.

## Aceite verificável

| Cenário | Resultado a demonstrar |
| --- | --- |
| Instalação do zero | Registrar resultado de cada pacote, comando, duração e versão. Uma falha reproduzida é um achado válido nesta etapa |
| Rodada e consulta | Apontar onde o resultado aparece, onde se perde e quando foi substituído por exemplo |
| Segunda execução | Repetir com o mesmo conjunto sintético e explicar diferenças. Identificar bloqueios antes de refatorar |

## Se houver falha

Preservar o primeiro erro com saída sanitizada. Isolar o pacote afetado e prosseguir nos demais. Não substituir um diagnóstico de falha por um resultado simulado.

**Revisão sugerida** — Desenvolvimento e operação. Entregar matriz de execução e roteiro de reprodução.

## Registro da execução

Usar o [modelo de evidência](README.md#registro-de-evidência). A leitura estática consta no [contexto](context.md). Ainda faltam os testes executáveis.
