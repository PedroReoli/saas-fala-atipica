# Operação no Admin

[Documentação](../README.md) / [Administração e licenças](README.md)

O [painel](../../Apps/Admin/src/operations/Control.tsx) usa GET e POST em /api/v1/admin/control. Para alterar uma política, envie a revisão atual e a ação. Em conflito 409, atualize os dados e reavalie a decisão. Alterações exigem código TOTP quando configurado, obrigatório em produção. Consulte a [implementação](../../Apps/api/src/admin/governance.js).

## Diagnóstico operacional

O [resumo de sinais](../../Apps/Admin/src/operations/Diagnostics.tsx) da Central de operações organiza uma leitura do serviço pelo horário de recebimento no dispositivo. **Atualizar central** faz uma nova consulta. Não há monitoramento em segundo plano nem envio automático de diagnósticos.

| Situação | Decisão |
| --- | --- |
| Cópia verificada há mais de 26 horas | Revisar o agendador e preservar a última cópia. A janela segue o [guia Docker](../release/docker.md). A ausência de sinal também é possível no desenvolvimento isolado. |
| Volume do banco sem espaço livre | Verificar o armazenamento antes de novas gravações. Uma medição indisponível não equivale a zero. |
| Falha na última inspeção concluída de banco ou auditoria | Investigar o resultado. Uma nova inspeção na fila não apaga o alerta anterior enquanto aquele resultado permanecer no histórico. |
| Incidente em aberto ou falha de servidor nos 15 minutos anteriores à consulta | Conferir a lista e os identificadores de requisição. O filtro considera somente as últimas 20 falhas mantidas pelo processo. É uma janela de triagem, sem garantia de cobertura. |

O [cálculo local](../../Apps/Admin/src/operations/signalRules.ts) separa sinais incompletos de situações que pedem resposta. Reiniciar o serviço limpa os históricos de inspeções e falhas na memória. Sem alertas visíveis, o operador ainda precisa verificar a restauração independente, a disponibilidade externa e a capacidade do volume. Veja os [testes dos critérios](../../Apps/Admin/test/signals.test.mjs).

## Leitura e resposta

- Confira versão, esquema, sessões, memória do processo, CPU acumulada e espaço livre no volume do banco. Sem arquivo ou sem medição, o espaço aparece indisponível. A data de backup representa o último sinal do agendador. Para concluir uma recuperação é preciso restaurar e conferir uma cópia separada.
- Correlacione uma falha recente pelo identificador de requisição. A lista em memória contém até 20 falhas do servidor. Registre um incidente de acesso, disponibilidade, privacidade, backup ou integridade, atribua gravidade e guarde a evidência em local restrito. Encerre o registro após a verificação. O painel não envia notificações externas.
- Em suspeita de acesso indevido, verifique [sessões e versões](dispositivos.md), revogue o acesso e confira o resultado. A [custódia dupla](../privacy/custodia.md) é opcional e exige preparo independente antes de uma emergência.
- A inspeção de banco verifica integridade e chaves estrangeiras. A de auditoria verifica os três gatilhos de proteção e a continuidade dos identificadores. A fila conserva até dez resultados no processo. Uma inspeção positiva não detecta toda adulteração. Compare com a [exportação independente de auditoria](../privacy/auditoria.md).
- Programe uma janela de até 24 horas ou cancele a janela vigente. A API sinaliza 503 durante a manutenção. Permanecem disponíveis as operações administrativas e, para sessões válidas, saída, privacidade, permissões e retirada de vínculos. O bloqueio de recursos por licença restringe rotas do PRO em team, reports, studio e care-plan. Não elimina conteúdo publicado nem revoga o vínculo da criança.

## Retenção

Sem prazo definido, o painel não seleciona mensagens para expurgo. Somente após decisão do controlador, configure entre 1 e 36.500 dias desde o encerramento do canal. Confira a contagem atual e confirme a remoção de até 500 mensagens por operação. Alteração na contagem exige nova análise. O procedimento é manual e irreversível na base ativa. Cópias anteriores têm ciclo de vida próprio. Consulte o [inventário de riscos](../privacy/impacto.md).

## Histórico, versões e avisos

A partir da migração 040, cada alteração aceita pela central registra a revisão, a operação e o administrador. O histórico exibe até 25 alterações por página. Para manutenção, prazo de retenção, restrições de licença e versão recomendada, compare os valores anteriores e novos. Não há reconstrução retroativa. A reativação de um recurso na lista de restrições segue a mesma confirmação e exigência de autenticador da suspensão.

O painel de operações consulta os indicadores a cada 15 segundos enquanto visível. Pause para examinar os valores. A retenção usa as licenças vigentes no início do mês UTC como base. Uma base vazia não gera percentual.

Em **Versões e atualizações**, compare a versão recomendada de cada aplicativo com as versões declaradas nas sessões ativas. A consulta agrupa até 100 combinações. Uma sessão não equivale a um dispositivo único. A recomendação não instala nem bloqueia versões.

Publique avisos de manutenção, privacidade, atualização ou suporte por 1 a 30 dias para profissionais, gestores ou responsáveis. O texto é predefinido. Confira até 50 avisos vigentes e retire os que perderam a validade. Cada adulto consulta até 30 avisos do próprio perfil, com os não lidos primeiro. A confirmação fica vinculada à conta. A restauração encerra avisos antigos. O Kids não recebe comunicados administrativos.

## Piloto e avaliações

Abra **Piloto e avaliações → Participantes** e informe o e-mail de uma conta adulta existente e desbloqueada. O convite interno fica disponível no aplicativo do profissional, responsável ou gestor. Nenhum e-mail é disparado. Use somente perfis fictícios em testes. O convite não cria conta, licença, vínculo ou acesso a dados clínicos.

O adulto pode aceitar, recusar ou sair. A suspensão no painel interrompe o envio de avaliações e cancela convites pendentes. O acesso normal à conta permanece independente. Para encerrar todo o acesso, use o bloqueio da conta em **Contas**. A restauração de backup suspende convites e participações vigentes. Depois de uma suspensão ou saída, um novo convite sempre exige outro aceite. Confirme com a pessoa antes de convidá-la novamente.

- Em **Participantes**, confira a situação, data da última alteração e total enviado. As ações usam revisões para evitar sobreposição. Em conflito, atualize a lista.
- Em **Novas avaliações**, inicie a análise. Em **Em análise**, conclua a triagem. O autor consulta a situação de suas últimas 20 avaliações no aplicativo. Fechar a análise não certifica a resolução de um problema.
- A fila da administração mostra assunto, nota, data e número de registro, sem o nome do autor. A base mantém a associação à conta para histórico e limites. Não há anonimato garantido. Não inclua dados pessoais, imagens ou texto clínico. Revise prazos de retenção e direitos do titular antes de um piloto com dados reais.
- A [API do piloto](../../Apps/api/src/admin/beta.js) usa GET e POST em /api/v1/beta e /api/v1/admin/beta. O envio exige participação ativa, categoria, nota de 1 a 5 e identificador de repetição. Há limite de dez avaliações por conta em 24 horas. A fila administrativa é paginada por section e before. A [migração 041](../../Apps/api/migrations/041-beta.sql) é obrigatória antes de usar os clientes atualizados.
