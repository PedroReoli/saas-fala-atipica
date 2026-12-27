# Verificações locais

[Scripts](../README.md) · [Engenharia](../../.docs/engineering/README.md)

| Verificação | Como executar | O que examina |
| --- | --- | --- |
| [Repositório](check-repository.mjs) | `npm run check` | Caixa dos caminhos, roteadores e exclusões do Git |
| [Documentação](check-docs.mjs) | `npm run check:docs` | Índices, links locais, seções e comandos npm |
| [Arquitetura](check-reolicode.mjs) | `npm run check:architecture` | Dependências entre pacotes, ciclos, imports e arquivos para revisão |
| [Concorrência](check-concurrency.cjs) | `npm run check:concurrency` | Leituras, escritas concorrentes e isolamento em banco temporário |

O [teste de configuração móvel](mobile-config.test.mjs) confere a origem de HTTP e Socket.IO em Kids e Tutors. O [teste do verificador de arquitetura](check-reolicode.test.mjs) usa módulos sintéticos para reproduzir dependências válidas e inválidas.

## Referências externas

O [verificador](check-references.mjs) e os [testes sem rede](check-references.test.mjs) rodam na candidata. Execute `npm run check:references` para validar IDs, campos essenciais, datas, URLs, títulos no BibTeX e presença de DOIs nas duas bibliografias. Confira a [metodologia](../../.docs/references/historico.md) antes de editar.

Use `npm run check:references -- --online` para consultar as URLs do catálogo e dos links Markdown em `.docs/references`. O comando faz até três consultas em paralelo, apenas por HTTPS nos domínios revisados, com limite de quatro redirecionamentos e 12 segundos por endereço. Retorna código diferente de zero se algum destino exigir revisão. Um bloqueio HTTP 403, redirecionamento recusado ou indisponibilidade de rede exige conferência manual. Uma resposta 2xx também pode ser uma página de aviso ou de autenticação. Nunca use o resultado para renovar automaticamente a data de leitura de um estudo.
