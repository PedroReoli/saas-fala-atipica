# Operação no Admin

[Documentação](../README.md) / [Administração e licenças](README.md)

O [painel](../../Apps/Admin/src/operations/Control.tsx) usa GET e POST em /api/v1/admin/control. Para alterar uma política, envie a revisão atual e a ação. Em conflito 409, atualize os dados e reavalie a decisão. Alterações exigem código TOTP quando configurado, obrigatório em produção. Consulte a [implementação](../../Apps/api/src/admin/governance.js).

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
