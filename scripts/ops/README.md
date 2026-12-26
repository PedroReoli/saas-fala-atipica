# Operações locais

[Scripts](../README.md) · [Guia de operação](../../.docs/operations/operations.md) · [Demonstração](../../.docs/operations/laboratorio.md)

Use `npm run ops` para abrir o menu. Ao acrescentar uma ação, confira como o catálogo interpreta os argumentos, como o executor seleciona a rotina e como o menu apresenta a escolha.

| Responsabilidade | Implementação | Teste |
| --- | --- | --- |
| Comandos e seleção de pacotes | [Menu](index.mjs), [painel de inicialização](ui.mjs), [catálogo](catalog.mjs), [executor](run.mjs) | [Menu](menu.test.mjs) |
| Diagnóstico de ambiente | [Doctor](doctor.mjs) | [Pré-requisitos](doctor.test.mjs) |
| Inicialização local | [Serviços](start.mjs), [demonstração](demo.mjs) | [Inicialização](start.test.mjs), [API descartável](../../Apps/api/test/demo.test.js) |
| Dados locais | [Armazenamento](storage.mjs) | [Recuperação](storage.test.mjs) |
| Cópias protegidas | [Cofre](vault.mjs) | [Integridade da cópia](vault.test.mjs) |
| Saúde da API | [Monitor](monitor.mjs) | [Monitoramento](monitor.test.mjs) |
| Empacotamento | [Build](build.mjs) | [Artefatos](build.test.mjs) |
| Versionamento | [Incremento](bump.mjs) | [Versões](bump.test.mjs) |
