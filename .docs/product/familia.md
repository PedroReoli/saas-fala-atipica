# Em casa · Tutors

[Documentação](../README.md) / [Produto e jornadas](README.md)

Na criança ativa abra **Em casa**. O resumo conta dias e rodadas sincronizadas nos últimos sete dias locais e avisa se o histórico de 100 rodadas é parcial. Em **Orientações**, filtre o plano por profissional quando houver mais de um autor.

- **Diário privado** guarda sentimentos do responsável, acontecimentos e dificuldades. **Álbum de conquistas** guarda lembranças em texto. Não há anexos. Somente o autor com vínculo vigente lê esses dados pelo aplicativo. O diário em **Mensagens** continua separado e envia o texto ao profissional escolhido.
- **Rotina diária** reúne passos ordenados por horário local. Cada passo pode ser compartilhado na criação com um único responsável já vinculado, após confirmação do e-mail. A pessoa pode ler esse passo, sem editar ou apagar. A permissão não muda os demais direitos do vínculo. O autor pode retirar essa permissão. Encerrar o vínculo ou bloquear qualquer um dos dois remove a permissão. A ação não recupera cópias já visualizadas.
- O botão de exclusão remove o texto e horário no banco ativo. Identificadores, categoria e data permanecem para impedir reenvio duplicado. A rotina não agenda notificações. Mensagens não são encaminhadas automaticamente. O SQLite é legível por quem tem acesso ao arquivo. Antes de uso real, validar guarda, representação, pedidos de acesso e descarte dos registros e cópias.

## Contrato v1

Em `/children/:childId/family`, GET usa section journal, album ou routine e offset para páginas de 20. POST recebe requestId UUID, kind e content de até 500 caracteres. O tipo routine exige starts HH:MM e aceita recipient. Identificador reutilizado com dados diferentes ou destinatário indisponível retorna conflito. PATCH em `/children/:childId/family/:entryId` recebe action revoke ou erase. A API verifica o vínculo, a conta e o autor. A trilha registra operação e identificadores sem texto nem e-mail.

[Implementação](../../Apps/api/src/care/family.js) · [Teste integrado](../../Apps/api/test/family.test.js)

## Acolhimento e acompanhamento

- **Hoje → Espaço de acolhimento** oferece apoio para um dia difícil, lembranças e orientação para procurar avaliação diante de preocupações. Em **Quero uma ideia**, alterne entre lanche, brincadeira e leitura. Há exemplos para gesto ou símbolo, palavra e pausa. A troca de situação limpa a escolha. Veja a [fundamentação](../references/decisoes.md). A escolha fica na tela, sem gravar sentimento ou transmitir mensagem.
- Em **Orientações → Biblioteca de orientações**, pesquise o conteúdo das orientações de relatórios liberados para sua conta e filtre pelo profissional. A busca ignora acentos e diferenças entre maiúsculas e minúsculas. Os resumos ficam no modo de relatórios completos. A tela apresenta cinco resultados por vez.
- Em **Em casa → Nossa semana**, confira os sete dias locais até hoje, quantas consultas com início no período foram concluídas e quantos relatórios com orientação foram atualizados no período. A pergunta para a família se baseia em um dos jogos mais frequentes entre as partidas disponíveis. Os totais se referem aos registros recebidos e não representam avaliação clínica.

## Calendário de casa

Em **Agenda**, navegue até 52 semanas para trás ou para a frente a partir de hoje. Cada dia reúne consultas não canceladas e a quantidade de itens particulares. Selecione o dia, escolha **Planejar atividade** ou **Registrar acontecimento**, informe a hora local e até 250 caracteres, depois guarde. A data indica o dia escolhido, independentemente do momento de criação. Trocar de dia descarta o rascunho. A exclusão requer confirmação.

Em /children/:childId/home, GET recebe from no formato AAAA-MM-DD e devolve sete dias desde essa data. POST exige requestId UUID, kind activity ou event, day, starts HH:MM e content. São dez itens ativos por responsável, criança e dia. Repetir um pedido idêntico devolve o identificador original. Uma divergência, repetição após exclusão ou excesso de itens retorna 409. DELETE /:entryId apaga o conteúdo, dia e hora do banco ativo, mantendo identificadores e tipo para evitar duplicação. O acesso exige vínculo vigente e a autoria do registro. Não há compartilhamento desses dados pelo aplicativo nem lembretes automáticos. O arquivo SQLite e as cópias anteriores exigem controle de acesso e prazos de descarte.

[Contrato do calendário](../../Apps/api/src/care/home.js) · [Migração 038](../../Apps/api/migrations/038-home.sql) · [Testes de privacidade](../../Apps/api/test/home.test.js)
