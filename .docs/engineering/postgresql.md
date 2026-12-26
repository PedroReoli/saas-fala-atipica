# Evolução do SQLite para PostgreSQL

[Documentação](../README.md) / [Engenharia e arquitetura](README.md) · [Operação local](../operations/operations.md)

**Proposta técnica de 26/12/2026.** A aplicação continua usando SQLite. Este roteiro cobre a preparação de uma alternativa e seus critérios de aceite. Não há conexão PostgreSQL, importador ou autorização para mover dados reais.

## Quando considerar a mudança

O [banco atual](../../Apps/api/src/core/db.js) usa uma conexão síncrona e transações de escrita imediata. A [camada HTTP](../../Apps/api/src/core/http.js) grava auditoria inclusive nas leituras protegidas. Comece medindo a mistura real de leituras e escritas, latência p50, p95 e p99 por rota, respostas 503 por ocupação, atraso do processo, fila e tamanho do arquivo. Compare janelas de pico e de repouso no mesmo hardware, com dados sintéticos equivalentes. Defina o orçamento de latência, a perda máxima de dados e o tempo máximo de recuperação com operação e produto antes do ensaio.

Se a espera pelo escritor impedir o atendimento desses objetivos após ajustes de consultas e índices, ou houver necessidade de uma base compartilhada por várias instâncias, faça um ensaio comparável com PostgreSQL. Uma mudança de banco sozinha não distribui os canais de [Socket.IO](../../Apps/api/src/core/events.js), os limites em memória nem as filas de inspeção.

## Fronteiras de implementação

1. Preserve o contrato HTTP e separe o acesso a dados primeiro em um domínio pequeno, por exemplo observações de habilidade. Use operações nomeadas para inserir, buscar por chave e agregar por mês. Compartilhe validações de domínio entre implementações.
2. O [executor atual](../../Apps/api/src/core/db.js) recusa promessas em transações. Crie para o destino um executor assíncrono que reserve uma conexão do conjunto por transação, aguarde todas as consultas, reverta em erro e libere a conexão no final. Atualize autenticação, verificação de vínculo, escrita, validação da saída e auditoria como uma unidade. Emita eventos depois da confirmação. Não misture consultas de conexões diferentes na mesma decisão.
3. Limite conexões por processo, tempo de consulta, espera por bloqueio e enfileiramento. Separe permissões de migração, aplicação e exportação. Use configuração exclusiva do ambiente e falha explícita para destino indisponível. Não volte silenciosamente a um arquivo local.
4. Preserve a sequência e os checksums das [migrações SQLite](../../Apps/api/migrations). Mantenha uma linha versionada própria para o novo destino e um mapa de equivalência por revisão. O [runtime](../../Apps/api/src/core/runtime.js), a inspeção, as rotinas do Admin, o monitor, o backup e a restauração precisam de implementações correspondentes antes de aceitar o novo modo.

## Paridade de dados e concorrência

| Evidência no SQLite | Tratamento no destino | Critério de paridade |
| --- | --- | --- |
| Identificadores textuais, NOCASE e sessões na [001](../../Apps/api/migrations/001-core.sql) | Conservar IDs opacos como texto. Comparar chaves normalizadas de e-mail e nomes por organização antes de fixar índices únicos. Preservar escala de segundos e milissegundos de cada campo | Rejeitar colisões sem fundir contas. Testar caixa, acentos, sessão vencida e bloqueio |
| Vínculos e licenças na [013](../../Apps/api/migrations/013-pro-licenses.sql) | Portar as visões licensed_pros e care_links e conferir a validade dentro da transação. Serializar convites concorrentes por criança | Duas adesões à última vaga deixam no máximo cinco profissionais. Revogar interrompe acesso em HTTP e em tempo real |
| Agenda na [003](../../Apps/api/migrations/003-clinical.sql) e reservas na [029](../../Apps/api/migrations/029-facilities.sql) | Distinguir instante UTC da consulta e dia civil com minutos locais da reserva. Bloquear a linha do recurso ou profissional antes de verificar sobreposição e inserir. Ordenar bloqueios de séries | Apenas uma reserva conflitante confirmada, horários adjacentes permitidos, cancelamento e rollback da série conferidos |
| Centavos, versões e faturas na [014](../../Apps/api/migrations/014-commerce.sql) | Manter inteiros e precisão dos totais na fronteira JavaScript. Portar a unicidade mensal parcial e a atualização condicionada à versão | Cobrança repetida, estorno e renovação concorrentes preservam um único efeito válido |
| Oficina na [026](../../Apps/api/migrations/026-studio.sql) e registros na [037](../../Apps/api/migrations/037-practice.sql) | Validar JSON antes de converter, adaptar extrações e substituir lastInsertRowid por RETURNING. Vincular a mensagem e sua categoria na mesma transação | Mesmo identificador e conteúdo devolvem recibo anterior. Divergência retorna 409. Expurgo remove marcadores |
| Trilha da [010](../../Apps/api/migrations/010-audit-guard.sql) e [inspeção](../../Apps/api/src/core/inspection.js) | Preservar identificadores históricos. Uma sequência isolada pode ter lacunas ou confirmar fora de ordem. Para manter o contrato atual, testar um contador transacional serializado no final da escrita e medir seu custo. Portar restrições de imutabilidade e [exportação](../../deploy/audit/run.mjs) | Falhas antes do commit e escritas paralelas não perdem eventos nem criam falsos alertas de lacuna. Conferir ordem, continuidade e último lote exportado |

## Ensaio e retorno

- **Preparação.** Em bases descartáveis, reproduzir o mesmo conjunto sintético e as mesmas versões de clientes nas duas implementações. As suítes atuais instanciam SQLite. Antes da comparação, parametrizar a criação da base e executar os mesmos fluxos funcionais, incluindo [compatibilidade](../../Apps/api/test/compatibility.test.js), [reservas](../../Apps/api/test/facilities.test.js), [conversas](../../Apps/api/test/team-chat.test.js) e [prática profissional](../../Apps/api/test/practice.test.js). Variar também concorrência, expiração durante espera e perda de recibo.
- **Carga.** Ensaiar com snapshot consistente e esquema destino vazio. Carregar pais antes dos dependentes. Conferir chaves estrangeiras, contagem por tabela e organização, valores financeiros, séries de auditoria, visões e igualdade de dados normalizados por chave primária. Registrar só resultados agregados. Abortar se houver divergência sem explicação. Testar a restauração independente do destino e medir os tempos.
- **Transição proposta.** Ensaiar primeiro somente leituras comparadas em uma cópia isolada. Para o corte autorizado, suspender novas entradas e tarefas, drenar requisições e conexões, verificar a [cópia](../operations/backup.md), aplicar o último lote, conferir a paridade e manter uma única origem gravável. Testar login, vínculo, autorização negada, gravação idempotente, evento e auditoria antes de liberar o tráfego.
- **Retorno.** Antes de qualquer escrita nova, pode-se descartar o destino e religar a origem preservada. Após a primeira escrita confirmada, congelar ambos, preservar cópias e conciliar alterações posteriores ao corte, inclusive revogações e exclusões. Não retornar ao snapshot antigo perdendo decisões recentes. Exigir um processo de reconciliação reversa já ensaiado ou manter o serviço em manutenção até a correção. O [planejador de imagens](../release/rollback.md) cobre outro problema.

Aprovar o corte somente após paridade funcional, revisão independente de acesso, restauração e retorno demonstrados, metas operacionais atingidas e autorização expressa. Atualmente a decisão permanece aberta.
