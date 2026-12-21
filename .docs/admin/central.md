# Operação no Admin

[Documentação](../README.md) / [Administração e licenças](README.md)

O [painel](../../Apps/Admin/src/operations/Control.tsx) usa GET e POST em /api/v1/admin/control. Para alterar uma política, envie a revisão atual e a ação. Em conflito 409, atualize os dados e reavalie a decisão. Alterações exigem código TOTP quando configurado, obrigatório em produção. Consulte a [implementação](../../Apps/api/src/admin/governance.js).

## Leitura e resposta

- Confira versão, esquema, sessões, memória do processo, CPU acumulada e espaço livre no volume do banco. Sem arquivo ou sem medição, o espaço aparece indisponível. A data de backup representa o último sinal do agendador. Para concluir uma recuperação é preciso restaurar e conferir uma cópia separada.
- Correlacione uma falha recente pelo identificador de requisição. A lista em memória contém até 20 falhas do servidor. Registre um incidente de acesso, disponibilidade, privacidade, backup ou integridade, atribua gravidade e guarde a evidência em local restrito. Encerre o registro após a verificação. O painel não envia notificações externas.
- Em suspeita de acesso indevido, verifique [sessões e versões](dispositivos.md), revogue o acesso e confira o resultado. A [custódia dupla](../privacy/custodia.md) é opcional e exige preparo independente antes de uma emergência.
- A inspeção de banco verifica integridade e chaves estrangeiras. A de auditoria verifica os três gatilhos de proteção e a continuidade dos identificadores. A fila conserva até dez resultados no processo. Uma inspeção positiva não detecta toda adulteração. Compare com a [exportação independente de auditoria](../privacy/auditoria.md).
- Programe uma janela de até 24 horas ou cancele a janela vigente. A API sinaliza 503 durante a manutenção. Permanecem disponíveis as operações administrativas e, para sessões válidas, saída, privacidade, permissões e retirada de vínculos. O bloqueio de recursos por licença restringe rotas do PRO em team, reports e care-plan. Não elimina conteúdo publicado nem revoga o vínculo da criança.

## Retenção

Sem prazo definido, o painel não seleciona mensagens para expurgo. Somente após decisão do controlador, configure entre 1 e 36.500 dias desde o encerramento do canal. Confira a contagem atual e confirme a remoção de até 500 mensagens por operação. Alteração na contagem exige nova análise. O procedimento é manual e irreversível na base ativa. Cópias anteriores têm ciclo de vida próprio. Consulte o [inventário de riscos](../privacy/impacto.md).
