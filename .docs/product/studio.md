# Oficina e acompanhamento profissional

[Documentação](../README.md) / [Produto e jornadas](README.md)

Para medir uma habilidade fora das respostas da Oficina, use o [registro privado de observações](objetivos.md#observações-privadas).

## Prescrição

No PRO, abra uma criança e entre em **Oficina**. Informe a habilidade, escreva a pergunta e escolha figuras ou palavras. Selecione de duas a cinco opções entre doze símbolos locais e confirme a alternativa correta. A quantidade de alternativas controla a dificuldade. Escolha o total de rodadas e o prazo, revise a prévia e envie. A ordem é sorteada a cada abertura no Kids. A instrução vai diretamente à criança, por isso deve conter apenas a pergunta.

No Kids, **Minhas atividades** consulta as propostas vigentes da equipe. A criança pode ouvir o enunciado se o som estiver ligado, escolher uma alternativa e voltar à lista. São necessárias conexão e sessão válida. Cada escolha confirmada conta uma rodada. A tentativa de reenvio na tela preserva o identificador caso o recibo se perca. Sair da tela antes da confirmação descarta essa referência. O aplicativo não guarda a atividade na fila offline de jogos.

No PRO, **Atualizar resultados** lista a quantidade de respostas e acertos, a última participação e a validade. Cada autor vê só as próprias propostas. A opção **Encerrar atividade** interrompe novas respostas sem apagar o histórico. O sistema limita cinco prescrições simultâneas por autor e criança, de uma a vinte rodadas cada, válidas por um a noventa dias. A perda do vínculo profissional encerra as propostas. A licença vencida impede a leitura pelo Kids enquanto estiver vencida.

A [migração 026](../../Apps/api/migrations/026-studio.sql) separa atividades e respostas das partidas livres. A [API](../../Apps/api/src/care/studio.js) oferece, sob /api/v1/children/:childId/studio, GET do autor com páginas de 20 via offset, POST de prescrição com UUID estável, POST /:taskId/stop, GET /play e POST /:taskId/answers. O servidor valida a escolha e calcula o resultado. Um mesmo UUID com conteúdo diferente retorna 409. O log não recebe os textos.

## Preparação da consulta

**Histórico** apresenta os totais de jogos sincronizados, mensagens recebidas, respostas da oficina do autor e faltas desde o final previsto do último atendimento concluído no passado. Sem atendimento concluído usa os últimos 30 dias. As contagens não interpretam os resultados. A linha do tempo traz até 30 registros por página, com horários do aparelho, notas do autor sem corpo, relatórios, eventos da agenda, objetivos atuais, jogos, mensagens recebidas e respostas.

**Lista de espera** no painel inicial mostra a ordem de inclusão. Em Histórico, inclua ou retire manualmente um paciente. Uma marcação futura não remove a pessoa automaticamente. Na agenda há opção de agendar de duas a doze sessões semanais após rever as datas locais. A série é criada em uma única transação. Cada horário pode ser reagendado ou cancelado individualmente. Após o fim previsto de um horário ainda planejado, **Registrar falta** pede confirmação e registra o cancelamento na agenda da família. Apenas o autor vê a indicação de falta no histórico. No relatório, o cabeçalho e a cor personalizam a impressão atual sem alterar o documento compartilhado.

A [migração 030](../../Apps/api/migrations/030-followup.sql) registra espera e ausência. O [contrato](../../Apps/api/src/care/followup.js) expõe GET /waiting, GET /children/:childId/followup e POST no mesmo caminho com /waiting e /:appointmentId/absence. O [agendamento de séries](../../Apps/api/src/care/clinical.js) usa POST /children/:childId/appointments/series. Os endpoints são exclusivos de profissionais autorizados. Resultados, perguntas, registros de espera e faltas devem integrar a revisão de retenção antes de uso real.
