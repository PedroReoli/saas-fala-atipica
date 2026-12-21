# Scripts do FalaAtípica

[Início](../README.md) · [Aplicativos](../Apps/README.md) · [Operação local](../.docs/operations/operations.md) · [Infraestrutura](../deploy/README.md)

Execute os comandos na raiz do repositório. Os atalhos npm permitem reorganizar os arquivos internos sem mudar a rotina de execução.

| Tarefa | Comando | Implementação |
| --- | --- | --- |
| Diagnosticar o ambiente | `npm run ops -- doctor` | [Diagnóstico](ops/doctor.mjs) |
| Abrir a demonstração temporária | `npm run demo` | [Demonstração](ops/demo.mjs) |
| Conferir repositório, documentação e testes de operação | `npm run check` | [Executor](ops/run.mjs) |
| Conferir guias, índices, âncoras e comandos | `npm run check:docs` | [Validador de documentação](checks/check-docs.mjs) |
| Conferir módulos, ciclos e fronteiras | `npm run check:architecture` | [Verificador ReoliCode](checks/check-reolicode.mjs) |
| Ensaiar concorrência em base descartável | `npm run check:concurrency` | [Concorrência](checks/check-concurrency.cjs) |
| Gerar o inventário de dependências | `npm run sbom --silent` | [CycloneDX](release/sbom.mjs) |
| Verificar uma candidata com Git limpo | `npm run candidate` | [Sequência de validação](release/verify-candidate.mjs) |

## Índices por pasta

- [Operações locais](ops/README.md) reúne menu, ambiente, armazenamento, builds e versões.
- [Verificações](checks/README.md) explica cada validação e os testes que conferem as regras.
- [Testes em navegador](browser/README.md) separa as jornadas por aplicativo e descreve os argumentos esperados.
- [Verificação de versões](release/README.md) mostra como a candidata, os pacotes e o inventário são conferidos.

O [atalho de push do T3](push-dev.mjs) mantém o caminho esperado pelo editor. Ele exige a antiga branch de desenvolvimento e recusa a main. Os [testes de destino](push-dev.test.mjs) conferem essa restrição sem enviar commits.
