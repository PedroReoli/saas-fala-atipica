# Funil comercial e custos

[Documentação](../README.md) / [Administração e licenças](README.md)

Abra **Admin → Comercial**. Cadastre um e-mail comercial por segmento (profissional, instituição ou patrocinador) e a data do próximo contato. Registre somente contatos autorizados. Não use dados clínicos ou de crianças. A política de guarda desse cadastro e do histórico precisa de aprovação antes de usar endereços reais.

A fila mostra primeiro as datas mais antigas. Em **Negociação e histórico**, registre uma proposta com mensalidade e validade. Uma proposta pode virar contrato. Para renovar, informe um vencimento posterior ao anterior. É possível encerrar uma negociação com motivo categorizado ou reabrir um interesse encerrado. O histórico mostra cada versão e valor informado. Registro interno, sem envio de proposta, assinatura, emissão de cobrança ou ativação automática. A concessão continua em [Profissionais](pro-plans.md) ou Licenças. Para patrocínios, o acompanhamento de contrapartidas permanece no painel próprio.

**Custos e recebimentos** apresenta os custos do mês selecionado e o total de faturas PRO baixadas naquele mês civil UTC. O valor usa o termo da versão faturada. O saldo parcial exclui recebimentos institucionais, patrocínios e outros movimentos não lançados. Corrija uma despesa por estorno e novo lançamento. Estornos ficam visíveis na competência de origem.

## API v1

Somente sessões Admin acessam `/admin/commercial`. GET aceita stage e offset. POST cria por UUID com versão zero ou registra etapa com a versão atual. Conflitos devolvem 409. GET `/:id/history` lista versões em ordem decrescente. Em `/costs`, GET exige month no formato AAAA-MM. POST aceita um lançamento em centavos inteiros ou estorno por UUID. A repetição do mesmo lançamento conserva uma entrada. As leituras têm páginas de até 20 itens. A API audita operação e identificador sem reproduzir o e-mail ou os valores. A [migração 031](../../Apps/api/migrations/031-commercial.sql) não altera licenças.
