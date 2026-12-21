# Em casa · Tutors

[Documentação](../README.md) / [Produto e jornadas](README.md)

Na criança ativa abra **Em casa**. O resumo conta dias e rodadas sincronizadas nos últimos sete dias locais e avisa se o histórico de 100 rodadas é parcial. Em **Orientações**, filtre o plano por profissional quando houver mais de um autor.

- **Diário privado** guarda sentimentos do responsável, acontecimentos e dificuldades. **Álbum de conquistas** guarda lembranças em texto. Não há anexos. Somente o autor com vínculo vigente lê esses dados pelo aplicativo. O diário em **Mensagens** continua separado e envia o texto ao profissional escolhido.
- **Rotina diária** reúne passos ordenados por horário local. Cada passo pode ser compartilhado na criação com um único responsável já vinculado, após confirmação do e-mail. A pessoa pode ler esse passo, sem editar ou apagar. A permissão não muda os demais direitos do vínculo. O autor pode retirar essa permissão. Encerrar o vínculo ou bloquear qualquer um dos dois remove a permissão. A ação não recupera cópias já visualizadas.
- O botão de exclusão remove o texto e horário no banco ativo. Identificadores, categoria e data permanecem para impedir reenvio duplicado. A rotina não agenda notificações. Mensagens não são encaminhadas automaticamente. O SQLite é legível por quem tem acesso ao arquivo. Antes de uso real, validar guarda, representação, pedidos de acesso e descarte dos registros e cópias.

## Contrato v1

Em `/children/:childId/family`, GET usa section journal, album ou routine e offset para páginas de 20. POST recebe requestId UUID, kind e content de até 500 caracteres. O tipo routine exige starts HH:MM e aceita recipient. Identificador reutilizado com dados diferentes ou destinatário indisponível retorna conflito. PATCH em `/children/:childId/family/:entryId` recebe action revoke ou erase. A API verifica o vínculo, a conta e o autor. A trilha registra operação e identificadores sem texto nem e-mail.

[Implementação](../../Apps/api/src/care/family.js) · [Teste integrado](../../Apps/api/test/family.test.js)
