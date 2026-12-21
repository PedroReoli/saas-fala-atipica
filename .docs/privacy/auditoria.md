# Auditoria incremental em volume independente

[Documentação](../README.md) / [Privacidade e segurança](README.md)

<details>
<summary>Nesta página</summary>

- [Escopo](#escopo)
- [Configurar em ambiente autorizado](#configurar-em-ambiente-autorizado)
- [Tratamento de alertas](#tratamento-de-alertas)
- [Evidência sintética](#evidência-sintética)
- [Investigação pelo Admin](#investigação-pelo-admin)

</details>

[CLI](../../deploy/audit/run.mjs) · [Testes](../../deploy/audit/run.test.mjs) · [Configuração](../../deploy/audit/audit.conf.example) · [Recuperação do banco](../operations/backup.md)

## Escopo

A rotina lê a tabela audit em uma transação SQLite somente de leitura com validação de origem e destino. Não executa migrações nem altera registros. O formato JSONL contém o número do evento, horário UTC de origem, ação, tipo e pseudônimo do ator, UUID de correlação quando válido e um autenticador encadeado HMAC-SHA-256. O cálculo inclui alvo e recurso para detectar divergências, mas esses identificadores ficam fora do arquivo. Cada lote tem no máximo 512 linhas. A rotina não inclui logs de sistema, eventos offline ou operações que a API não gravou.

Os pseudônimos e UUIDs ainda podem identificar pessoas por correlação. O destino exige criptografia de transporte e disco, controle de acesso, monitoramento do operador e política de retenção. A rotina nunca apaga lotes publicados. Adotar retenção protegida pelo provedor e custódia independente. A chave e os arquivos em poder do mesmo administrador não garantem imutabilidade. Uma reversão simultânea da base, do cursor e de todo o volume pode passar despercebida. Manter em outro domínio de confiança registros dos últimos lotes confirmados.

## Configurar em ambiente autorizado

1. Usar Linux e a versão de Node da API. Definir FALA_DB_PATH para a base em disco com a migração 009 ou posterior. O usuário da unidade precisa conseguir ler a base e os arquivos auxiliares SQLite. O modelo usa a conta da aplicação sob uma montagem somente de leitura da base.
2. Provisionar uma chave exclusiva de 32 bytes binários em FALA_AUDIT_KEY_FILE, modo 0600. Separar das chaves de backup, JWT e MFA. Guardar outra cópia sob custódia independente. FALA_AUDIT_STATE_DIR aponta para uma pasta local privada fora do diretório da base e da área restaurada. Preservar o cursor independentemente da base.
3. Definir FALA_AUDIT_MOUNT para uma montagem Linux visível em /proc/self/mountinfo em dispositivo diferente da base, chave e cursor. FALA_AUDIT_REMOTE_DIR é um subdiretório exclusivo do volume. Usar caminhos absolutos canônicos fora do projeto. As duas pastas pertencem à conta do serviço com modo 0700. A montagem precisa suportar links físicos e sincronização de arquivos e diretórios. Verificar a identidade do armazenamento e limitar o acesso também no provedor.
4. Ajustar os caminhos e a conta do [serviço](../../deploy/audit/fala-audit.service) e a cadência do [timer](../../deploy/audit/fala-audit.timer). O exemplo roda a cada quinze minutos. Validar sob as mesmas permissões da unidade antes de ativar. Os modelos não foram instalados.

Na raiz da revisão, com as variáveis injetadas, executar a exportação e a conferência separadamente.

```sh
node deploy/audit/run.mjs run
node deploy/audit/run.mjs check
```

O modo run publica somente eventos novos, sincroniza e relê cada lote e só então substitui cursor.json por renomeação atômica. Se a execução parar após publicar o lote, a próxima verifica o conteúdo antes de avançar o cursor. O modo check exige que destino e cursor já reflitam todos os eventos da transação. Uma escrita entre os dois comandos pode gerar o aviso pending. Nesse caso, repetir run e conferir outra vez.

O conteúdo de todo o prefixo já publicado é comparado a cada execução. A leitura cresce com o histórico, mesmo quando nada é adicionado. A transação pode prolongar contenção de escrita em modo de journal tradicional ou o crescimento do WAL. Medir a duração e o impacto com dados sintéticos representativos antes de definir a frequência e particionar o histórico. Eventos posteriores à última exportação ainda podem se perder em caso de desastre.

## Tratamento de alertas

A falha tratada emite audit.alert com horário e fase, e termina com código 1. O sucesso emite audit.ok com último número e quantidade exportada. Acompanhar também falha da unidade e ausência de execução. Em lock, confirmar parada do escritor antes de examinar .audit-lock e resíduos .writing-. Em mount, confirmar volume, identidade e permissões. Em history ou cursor, suspender o timer e preservar os três conjuntos de evidências. Comparar a revisão da chave, a restauração do banco, o cursor e os arquivos externos. Nunca apagar o cursor para forçar a aceitação de uma divergência.

Uma restauração antiga pode omitir eventos já publicados ou reutilizar um identificador. Conferir com check antes de reabrir o serviço. Se a divergência for confirmada, recuperar uma base compatível ou registrar formalmente a lacuna, preservar a série antiga e abrir uma nova série com diretórios e chave próprios após autorização. Usar o mesmo procedimento para rotação de chave e encerramento de uma janela de retenção. Os arquivos minimizados não permitem reconstruir a base clínica.

## Evidência sintética

```sh
node --test deploy/audit/run.test.mjs
systemd-analyze verify deploy/audit/fala-audit.service deploy/audit/fala-audit.timer
```

Em 20/12/2026, o ensaio usou uma base descartável e /dev/shm como sistema de arquivos secundário volátil. A primeira versão tentava continuar um iterador SQLite já encerrado. A correção foi verificada com lotes completos e parciais, retomada, leitura sem alteração da base, adulteração de linha antiga, restauração com eventos faltantes, chave trocada, volume incorreto e arquivos externos alterados ou removidos. A operação real no provedor e o acionamento do plantão seguem pendentes.

## Investigação pelo Admin

Em Auditoria LGPD, confira a fila recebida, os protocolos em análise, o mais antigo pendente e as recusas registradas em 24 horas. Esses números são globais. Filtre eventos por categoria e pelo UUID da requisição recebido no suporte. A página mostra a origem da ação, horário, operação e correlação, sem conteúdo clínico ou identificador do paciente. As consultas também entram na trilha. Use o cursor para percorrer registros anteriores sem repetir os novos.

As respostas 400, 401, 403, 404, 409 e 415 das rotas que já instalaram o registro de recusa deixam eventos de auditoria, inclusive para tentativas de escrita conflitantes. Falhas anteriores à identificação da rota, como corpo JSON ilegível, limitação global ou origem recusada, não entram nesse contador. Consulte também o log HTTP. A ausência de evento não prova ausência de tentativa. As decisões de transferência e publicação ficam na transação que altera o estado. Uma falha ao gravar a trilha desfaz a escrita.
