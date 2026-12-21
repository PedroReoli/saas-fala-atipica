# Infraestrutura

[Início](../README.md) · [Scripts de desenvolvimento](../scripts/README.md) · [Versões e recuperação](../.docs/release/README.md)

| Finalidade | Arquivos | Procedimento |
| --- | --- | --- |
| Instalação em host único | [Compose](../compose.yaml), [atalho](../fala) e [Docker](docker) | [Validar a configuração e os volumes](../.docs/release/docker.md) |
| Ensaio isolado | [Preparar](prepare.mjs), [servir](serve.mjs) e [verificar](smoke.mjs) | [Homologação sintética](../.docs/release/hosting.md) |
| Serviços persistentes | [Serviços e alertas](production) | [Preparação de produção](../.docs/release/producao.md) |
| Recuperação | [Cópias](backup) e [planejador](docker/rollback.mjs) | [Backup](../.docs/operations/backup.md) e [retorno de versão](../.docs/release/rollback.md) |
| Evidências | [Exportação de eventos](audit) | [Auditoria](../.docs/privacy/auditoria.md) |

Na raiz, `./fala check` confere a configuração sem iniciar os serviços. Para experimentar os aplicativos sem infraestrutura persistente, use o [laboratório](../.docs/operations/laboratorio.md).
