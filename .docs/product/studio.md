# Oficina e acompanhamento profissional

[Documentação](../README.md) / [Produto e jornadas](README.md)

[Prescrição](#prescrição) · [Preparação da consulta](#preparação-da-consulta) · [Anamnese e evolução](#anamnese-e-evolução) · [Série mensal](#plano-e-série-mensal) · [Coordenação](#coordenação-da-dupla) · [API](#contrato-da-revisão-037)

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

## Anamnese e evolução

Em **Notas**, escolha um atendimento iniciado ou concluído e abra **Roteiro de anamnese e evolução**. Há dois roteiros para cada uma das cinco áreas. Edite os tópicos, deixe uma linha vazia para omiti-la ou acrescente novos campos até o limite de doze. **Inserir no rascunho** acrescenta o roteiro ao texto atual sem salvar. Escreva as respostas no editor e revise a nota antes de gravar. O limite da anotação é de 8.000 caracteres.

A personalização vale para o registro atual. Apenas o que entrou na anotação salva permanece no histórico privado, sob as mesmas regras de versão e correção. Um roteiro não preenchido não constitui avaliação. O profissional decide o que é pertinente registrar.

## Plano e série mensal

A guia **Plano** permite filtrar os objetivos por profissional quando há mais de um autor visível. Cada pessoa edita os próprios objetivos. Para cada observação privada, **Comparar por mês** consulta até doze meses UTC com registros do mesmo autor, criança, posição, versão, habilidade e prazo. A porcentagem usa a soma das ocorrências dividida pela soma das oportunidades. Meses sem amostra ficam de fora. Compare os denominadores antes de interpretar o gráfico.

Em **Níveis dos jogos no Kids**, um profissional vinculado pode configurar o intervalo de 1 a 3, fixar um nível usando limites iguais ou habilitar a adaptação. A opção de preferência local delega a adaptação ao aparelho dentro dos limites definidos. Trata-se de uma configuração única da criança. Releia ao encontrar conflito de revisão para evitar sobrescrever outra alteração. Se o autor perder o acesso, o Kids recebe o intervalo padrão enquanto essa configuração estiver indisponível. Desvincular ou bloquear o autor remove o ajuste. O dispositivo precisa consultar novamente a API para obter os novos limites.

## Coordenação da dupla

Em **Equipe**, abra **Plano, atas e atividades** com o colega autorizado no Tutors. O plano conjunto registra um objetivo, as contribuições e os responsáveis pela revisão. A ata reúne participantes e data, decisões, encaminhamento, responsável e prazo, todos em texto livre. A biblioteca aceita atividades próprias ou adaptadas das ideias para casa. **Adaptar atividade** copia uma proposta para um novo rascunho da mesma dupla. A prescrição para o Kids continua na Oficina.

Os três formatos geram mensagens legíveis na conversa e filtráveis por categoria, vinte por página. Cada requisição revalida o canal. Com a tela visível, a consulta se repete a cada 30 segundos. Encerrar a autorização retira o acesso e uma nova conversa começa vazia. O expurgo de mensagens também remove seus marcadores de categoria. Nenhum registro avisa automaticamente a família, agenda prazos ou transfere conteúdo para outra dupla.

## Contrato da revisão 037

Sob /api/v1/children/:childId, [as rotas de prática](../../Apps/api/src/care/practice.js) incluem os seguintes recursos.

| Caminho | Método e acesso |
| --- | --- |
| /practice/difficulty | GET do Kids com min, max e adaptive |
| /care-plan/difficulty | GET e POST do PRO com revisão opaca, inicialmente nula. Revisão divergente retorna 409 |
| /care-plan/observations/:observationId/months | GET do autor da observação |
| /team/:channelId/records | GET por kind e before opcional. POST com kind, title, detail, action e requestId. Reenvio divergente retorna 409 |

A [migração 037](../../Apps/api/migrations/037-practice.sql) indexa categorias e observações. Os textos compartilhados seguem a [política das conversas](conversas.md). O uso de relatórios e roteiros exige avaliação profissional e revisão de privacidade antes do piloto.
