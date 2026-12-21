# Conversas privadas da equipe

[Documentação](../README.md) / [Produto e jornadas](README.md)

Em **Tutors → Vínculos**, a pessoa responsável vê as duplas possíveis entre profissionais com licença e vínculo ativos. Selecione **Autorizar conversa** e confirme. Em **PRO → criança → Equipe**, cada integrante pode abrir as conversas que recebeu. Com cinco profissionais há até dez duplas, todas desativadas inicialmente. Uma autorização vale só para aquela criança e aquela dupla.

Qualquer responsável vinculado pode encerrar a conversa. O conteúdo não é exibido ao responsável, às outras duplas, à instituição, ao Kids nem ao painel administrativo. Compartilhe apenas informações necessárias para coordenar o cuidado. O texto não integra automaticamente o relatório ou o prontuário.

A API verifica a cada leitura e envio os vínculos da dupla e de quem autorizou. Revogar um desses vínculos, bloquear a conta, suspender a licença ou restaurar uma cópia fecha a conversa. A expiração impede leituras e envios e a renovação após vencimento exige nova autorização. Uma autorização nova cria um canal vazio. A aba visível reconsulta o servidor a cada 30 segundos e ao voltar do segundo plano. O encerramento não apaga cópias já vistas.

## Contrato v1

Sob `/children/:childId/team`, GET lista as duplas visíveis. POST do responsável exige `first`, `second`, `version` e `channel` exatamente como recebidos, usando os identificadores dos profissionais. Para abrir, o responsável também precisa confirmar o aviso atual enviando `termsVersion: "1"`. O histórico das próprias autorizações em `GET /permissions` retorna até 20 itens. Use `DELETE /permissions/:id` para revogar uma permissão própria. Consulte a [retenção de mensagens encerradas](../admin/central.md). Um canal nulo permite abrir e um canal existente permite fechar. Versão desatualizada retorna 409. Só os dois profissionais autorizados usam GET e POST em `/:channelId/messages`. GET devolve até 30 mensagens por página da mais recente para a mais antiga. Use a última sequência em `before` para continuar. POST recebe texto de até mil caracteres em `content` e um UUID em `requestId`. Uma repetição idêntica recebe o mesmo recibo. Uma divergência retorna 409.

A [migração 025](../../Apps/api/migrations/025-team-chat.sql) mantém autorizações, encerramentos e mensagens no banco. A trilha registra a operação e identificadores sem o texto. O conteúdo permanece legível no SQLite pelo operador com acesso ao arquivo. A autorização no aplicativo exige validação de representação, finalidade e política de guarda pelo controlador antes de qualquer uso real. Não há expurgo automático das mensagens. Inclua histórico, cópias e eventuais pedidos de acesso no processo de privacidade.

[Testes de isolamento](../../Apps/api/test/team-chat.test.js) · [Ensaio de restauração](../../Apps/api/test/maintenance.test.js) · [Jornada de navegador](../../scripts/browser/journey.cjs)
