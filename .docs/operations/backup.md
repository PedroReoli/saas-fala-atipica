# Backup periódico e recuperação em outro volume

[Documentação](../README.md) / [Desenvolvimento e operação](README.md)

[Operação local](operations.md) · [Rotina Linux](../../deploy/backup/run.mjs) · [Exemplo de configuração](../../deploy/backup/backup.conf.example) · [Testes](../../deploy/backup/run.test.mjs)

Consulte também o [modo Docker](../release/docker.md). PINs de ajustes presentes na cópia permanecem bloqueados até a redefinição pelo responsável. Após restaurar a base, será preciso [emitir novamente os autenticadores da equipe](../privacy/mfa.md). Inclua essa etapa no tempo de recuperação.

## Preparação

A rotina atende uma base SQLite em disco e um único processo de cópia. A homologação em memória não grava um arquivo recuperável. O exemplo de agendamento é diário às 02h UTC com tolerância aleatória de cinco minutos e checagem de hora em hora. A operação deve aprovar a frequência conforme a perda suportável e medir o tempo de retomada em outro host. Nenhuma unidade foi instalada ou ativada nesta entrega.

1. Em Linux com Node compatível com o projeto, disponibilizar a árvore de código da revisão aprovada somente para leitura. Ajustar o usuário de serviço, o caminho do Node e a pasta de trabalho no [modelo de serviço](../../deploy/backup/fala-backup@.service). A conta precisa ler a base ativa e arquivos auxiliares do SQLite, inclusive WAL quando aplicável. Validar leitura com o modo de journal usado pelo serviço. Não conceder administração do host.
2. Configurar os caminhos absolutos canônicos sem links ou barra final no arquivo indicado por EnvironmentFile. FALA_DB_PATH aponta para o banco fora do projeto. FALA_BACKUP_DIR aponta para um diretório local exclusivo em volume protegido. Reservar espaço para os temporários em claro usados na validação e todas as cópias cifradas. Proteger também o arquivo de configuração.
3. Provisionar uma montagem de armazenamento independente em FALA_BACKUP_MOUNT. FALA_BACKUP_REMOTE_DIR deve ser subdiretório dedicado dessa montagem. Ambos os diretórios de cópias devem pertencer ao usuário de serviço com modo 0700. Ajustar ReadWritePaths na unidade para esses dois diretórios. São necessários links físicos, sincronização de diretório e permissões POSIX. A rotina exige montagem visível em /proc/self/mountinfo em dispositivo distinto da base e do destino local. Confirmar à parte a identidade, persistência, região, controle de acesso e independência física do destino. Usar proteção contra exclusão sob custódia separada.
4. Fornecer FALA_BACKUP_KEY_FILE, arquivo de 32 bytes aleatórios, modo 0600, fora do projeto e dos dois diretórios de cópias. Seguir o [guia de criação](operations.md#backup-cifrado-e-ensaio-de-recuperação). Manter chave recuperável separadamente do host e da cópia. Na rotação, iniciar diretórios novos e preservar acesso controlado à chave anterior até o fim da retenção e a validação das duas gerações.
5. Conferir os [modelos de cópia](../../deploy/backup/fala-backup@run.timer) e [verificação](../../deploy/backup/fala-backup@check.timer). Usar os três arquivos em conjunto. A ativação no destino depende da autorização do operador, provisionamento prévio e teste sob a mesma conta. Executar a primeira cópia e checagem antes de iniciar os timers. Configurar uma verificação independente de que o agendador realmente está ativo.

## Ensaiar e operar

Sem tocar em bancos existentes, testar a partir da raiz em Linux com /dev/shm gravável e em outro dispositivo que o diretório temporário.

```sh
node --test deploy/backup/run.test.mjs scripts/ops/vault.test.mjs
systemd-analyze verify deploy/backup/fala-backup@.service deploy/backup/*.timer
```

Em ambiente autorizado com as variáveis injetadas no processo, usar as operações abaixo.

```sh
node deploy/backup/run.mjs run
node deploy/backup/run.mjs check
node deploy/backup/run.mjs verify
```

- **run** gera o snapshot cifrado com AES-256-GCM, testa a restauração, envia apenas o arquivo cifrado, sincroniza e testa novamente a restauração lendo o segundo volume. Publica last-success.json somente depois de concluir a retenção. Se o segundo volume estiver indisponível, a cópia local gerada permanece e o registro de sucesso anterior continua válido apenas para o ciclo anterior. O próximo ciclo cria um novo snapshot. Uma cópia que ficou só no host continua exposta à perda do host.
- **check** confere montagem, presença dos dois arquivos e idade desde o início da última execução bem-sucedida. FALA_BACKUP_MAX_HOURS aceita 1 a 8760 horas, padrão 26. **verify** também autentica e recupera a última cópia externa em área local descartável. Essa rotina depende do host original e do recibo. Em desastre, seguir a recuperação independente abaixo.
- **Retenção** fica desligada quando FALA_BACKUP_KEEP_DAYS está ausente. Definir de 1 a 3650 dias autoriza remoção automática em ambos os diretórios exclusivos. Não misturar backups manuais nesses diretórios. A política usa a data de modificação, preserva a cópia atual e a anterior, e testa a recuperação da anterior e de cada candidata antes da remoção. Falhas de verificação interrompem a rotina. Arquivos já removidos continuam removidos. Configurar alerta de espaço, política de retenção do provedor e revisão de relógio.

## Alarme e recuperação independente

Em falha tratada, o processo termina com código 1 e emite backup.alert com horário e fase no stderr. Em sucesso emite backup.ok. Consultar o journal com `journalctl -t fala-backup` e o estado das unidades. Falha ao carregar a configuração, encerramento abrupto ou parada do host pode impedir a emissão. O plantão deve acompanhar também a ausência de sucesso e a falha das unidades por canal externo aprovado. Se a fase for lock, confirmar que não existe cópia ativa antes de investigar .backup-lock e resíduos temporários sob acesso restrito. Nunca apagar um bloqueio de processo ativo.

Para um ensaio de desastre, isolar outro host, obter a revisão correspondente, provisionar a chave correta separadamente e trazer uma cópia .sqlite.enc para backups/ do clone isolado, preservando o nome original. Usar o [roteiro de restauração](operations.md#backup-cifrado-e-ensaio-de-recuperação) com verify e restore. O resultado é um novo arquivo. As sessões e os convites pendentes são invalidados. Conferir integridade, horário das últimas escritas recuperadas, acessos posteriormente revogados, correções e pedidos de remoção. Medir perda e tempo até uma leitura autorizada. Manter o atendimento suspenso até o aceite e a troca autorizada. Para interromper o agendamento, desativar os dois timers no host autorizado, aguardar o término de eventual execução e preservar as cópias e as chaves.

Em 20/12/2026, quatro testes passaram em Linux, incluindo restauração em separado, falha de montagem, bloqueio, atraso, adulteração e retenção. O segundo sistema de arquivos do teste foi /dev/shm, volátil e exclusivo do ensaio. A validação estática das unidades passou. Faltam ensaio no armazenamento escolhido, ativação autorizada e confirmação do alerta externo.

Na restauração a partir da migração 016, os pedidos de transferência de profissional pendentes também são descartados. O [ensaio de recuperação](../../Apps/api/test/recovery.test.js) verifica a contagem e a recusa do código anterior. Antes de reabrir a operação, reconciliar com o histórico mais recente as decisões de acesso, objetivos compartilhados, boletins retirados, faturas baixadas e pedidos de titulares. Restaurar uma fotografia antiga não recompõe decisões posteriores.
