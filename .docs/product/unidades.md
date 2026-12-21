# Unidades e vagas na Institution

[Documentação](../README.md) / [Produto e jornadas](README.md)

Em **Unidades**, titular ou coordenação pode cadastrar uma sede, definir vagas para profissionais e distribuir os profissionais e grupos já vinculados à organização. Sem cadastro, a operação anterior continua disponível.

Cada profissional ocupa uma vaga em no máximo uma unidade por organização. A quantidade de vagas é definida pela gestão entre 1 e 10.000. É um limite de planejamento de equipe, independente de licença individual, matrículas ou capacidade de atendimento. Grupos e turmas não consomem vagas. A opção **Sem unidade** libera a alocação. Saída ou revogação de membro e encerramento de grupo removem a alocação na mesma transação. A unidade pode ser renomeada e redimensionada. Não há exclusão de unidades nesta versão.

## Contrato

Em `/api/v1/organizations/{orgId}/units`, GET lista vagas, ocupação e grupos. POST recebe `name` e `capacity`. Para editar envie também `edit` com `id` e `revision` atuais. Em `/units/directory` sob a mesma organização, GET lista profissionais e grupos ativos. POST recebe `kind` (pro ou group), `id`, `previous` e `unitId`. Use null para ausência de unidade. GET aceita limit de 1 a 100 e offset de 0 a 100.000. Após conflito 409, atualize a lista e confira vagas, nome e alocação.

A migração 022 cria estruturas vazias e chaves compostas por organização. A API serializa as escritas com a auditoria, confere o vínculo ativo e recusa redução abaixo da ocupação. Com licença institucional obrigatória, criar unidade, aumentar vagas e alocar exigem vigência. Consultar e liberar continuam disponíveis. A distribuição não concede acesso nem habilita relatórios por unidade. A API não retorna crianças, matrículas ou informações clínicas nestas quatro operações.
