# Verificações locais

[Scripts](../README.md) · [Engenharia](../../.docs/engineering/README.md)

| Verificação | Como executar | O que examina |
| --- | --- | --- |
| [Repositório](check-repository.mjs) | `npm run check` | Caixa dos caminhos, roteadores e exclusões do Git |
| [Documentação](check-docs.mjs) | `npm run check:docs` | Índices, links locais, seções e comandos npm |
| [Arquitetura](check-reolicode.mjs) | `npm run check:architecture` | Dependências entre pacotes, ciclos, imports e arquivos para revisão |
| [Concorrência](check-concurrency.cjs) | `npm run check:concurrency` | Leituras, escritas concorrentes e isolamento em banco temporário |

O [teste de configuração móvel](mobile-config.test.mjs) confere a origem de HTTP e Socket.IO em Kids e Tutors. O [teste do verificador de arquitetura](check-reolicode.test.mjs) usa módulos sintéticos para reproduzir dependências válidas e inválidas.
