# Recursos e reservas institucionais

[Documentação](../README.md) / [Produto e jornadas](README.md)

Abra **Institution → Recursos** na organização ativa. A titularidade cria salas e equipamentos para uso geral ou para uma unidade existente. Cada recurso recebe uma capacidade e um nome exclusivo na organização. Use nomes operacionais sem dados pessoais. Apenas a titularidade altera a marca e a cor da agenda, com controle de versão. A personalização vale para esse painel. Em **Unidades → Organograma por unidade** há uma árvore de distribuição que não cria relações de subordinação nem atribui atendimentos a pacientes.

A coordenação consulta os recursos da organização. A titularidade pode permitir ou retirar o direito de reservar e cancelar para a coordenação inteira. O profissional e o responsável não têm acesso a esses dados. O limite comercial vigente vale para criar recursos e reservar. A retirada de uma autorização ou o vencimento de uma licença não desfaz reservas confirmadas.

Selecione um dia, abra a agenda do recurso e informe início, fim e quantidade de vagas. A data e o horário são civis da unidade, sem conversão entre fusos. A agenda representa planejamento, sem disparo de alarmes. Uma reserva utiliza o recurso inteiro durante o intervalo, ainda que haja vagas ociosas. O cálculo de ocupação considera as vagas utilizadas ponderadas pela duração e divide pelo total de vagas disponíveis durante os horários reservados. Não mede presença nem usa horários de funcionamento. A impressão da página atual usa a função do navegador.

## API

Sob `/api/v1/organizations/:orgId/facilities`, GET exige day no formato AAAA-MM-DD e aceita offset em páginas de 50 recursos. GET em `/:resourceId/bookings` consulta o dia civil com no máximo 96 horários. POST no caminho inicial aceita as ações settings, create, reserve e cancel. start e end são minutos desde meia-noite, intervalo mínimo de 15 minutos e término exclusivo no máximo em 1440. A transação impede reservas simultâneas sobrepostas. Em conflito, atualize e escolha outro horário. Os cancelamentos são registrados, sem remoção do histórico. Não há vínculos clínicos, agenda automática recorrente de salas ou anexos.

[Implementação](../../Apps/api/src/institution/facilities.js) · [Teste integrado](../../Apps/api/test/facilities.test.js)

## Permissão individual da coordenação

Em **Recursos → Acesso individual**, a titularidade seleciona a conta. A opção padrão segue o que estiver configurado para a coordenação, inclusive se o padrão mudar. A opção somente consulta impede reserva e cancelamento mesmo com padrão geral permissivo. Os demais escopos autorizam reserva e cancelamento em toda a organização ou exclusivamente numa unidade. A permissão por unidade não inclui recursos gerais. A consulta da agenda continua disponível a toda a gestão. A regra não afeta prontuários.

Somente o titular pode consultar outra conta com managerId no GET. Para alterar use POST action permission com managerId, revision atual, scope default, read, org ou unit, e unitId preenchido somente no último caso. Confirme a licença antes de ampliar o escopo. A coordenação precisa de licença ativa para reservar e cancelar quando o controle comercial está ligado. Desvincular ou bloquear deixa a conta em modo consulta caso seja reativada. A restauração de cópia remove as permissões individuais e gerais de escrita da coordenação. A titularidade deve revisar e conceder novamente as necessárias.

## Planejamento mensal

Em **Planejamento**, selecione o mês e escolha Capacidade ou Frequência. O painel mostra até 50 unidades por página e imprime a página atual. A titularidade personaliza o título e o rodapé dos dois modelos da organização. Evite nomes de pacientes e informações clínicas.

Em **Editar totais do mês**, a titularidade registra horários disponíveis, agendamentos sem cancelamentos e faltas por unidade. Utilização divide agendamentos por horários disponíveis e pode superar 100%. Frequência apresenta faltas divididas pelos agendamentos. Uma base igual a zero fica sem percentual. A equipe reflete a alocação atual. As horas de recursos somam reservas vigentes no mês. Esses números não identificam pacientes nem fornecem uma série histórica de funcionários.

A coordenação pode consultar os resultados. Em conflito de edição, atualize a consulta e confira os totais antes de salvar novamente. O [contrato](../../Apps/api/src/institution/planning.js) usa revisões independentes por unidade e mês ou por modelo.
