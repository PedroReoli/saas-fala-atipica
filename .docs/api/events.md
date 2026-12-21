# Eventos de atividade

[Documentação](../README.md) / [API e integração](README.md)

O [servidor Socket.IO](../../Apps/api/src/core/events.js) usa a origem da API e o caminho padrão /socket.io. Envie o token em auth.token no handshake. O servidor aceita sessões de criança, tutor e profissional. O cliente não publica eventos de negócio nem escolhe uma sala.

Após confirmar uma nova tentativa, o servidor verifica novamente a sessão e o vínculo de cada destinatário, incluindo a [licença profissional e os requisitos da família](api.md). Só então emite `activity.changed` versão 1 com `{"version":1,"childId":"child-1"}`. Não envia pontuação ou texto clínico. Repetir a mesma tentativa, rejeitar uma escrita ou executar rollback não gera aviso.

O cliente deve consultar o [histórico autorizado](api.md) após receber o aviso ou reconectar. O evento não tem garantia de entrega. Logout e bloqueio administrativo invalidam a conexão. Administradores e gestores ficam fora do canal. A trilha registra avisos emitidos e recusas de autenticação. O [ensaio WSS](../release/hosting.md) verifica a conexão por TLS. Expiração é verificada nas entregas e a cada minuto. A revogação do vínculo interrompe entregas para aquela criança, sem remover vínculos independentes.

A implementação usa um processo. Validar distribuição de notificações e revogação entre instâncias antes de escalar horizontalmente.
