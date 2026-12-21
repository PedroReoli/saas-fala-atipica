# Condições comerciais da licença PRO

[Documentação](../README.md) / [Administração e licenças](README.md)

No Admin, abra **Profissionais** e analise o pedido. Confira a habilitação, selecione as condições para a vigência e informe a validade. Cada decisão exige a versão atual da licença. Somente o Admin decide. Nenhuma oferta é pública e não há cobrança ou renovação automática.

| Condição | Regra |
| --- | --- |
| Sem limite contratual | Mantém o modelo de mensalidade livre. O limite de cinco profissionais por criança continua em vigor. |
| Plano com limite | Informe nome e quantidade máxima de crianças vinculadas à conta, entre 1 e 10.000. |
| Teste gratuito | Uma concessão por conta, mensalidade zero até o vencimento definido pelo Admin. |
| Plano com cupom | Informe preço integral e desconto mensal fixo para essa vigência. Um uso por código por conta. |

Os planos são individuais por vigência. O nome identifica a condição, sem efeito sobre outros contratos. Use nomes de plano e códigos de campanha sem dados pessoais. Ao renovar, confirme novamente preço e limite. O Admin apresenta o preço integral para ofertas anteriores com cupom. A aprovação simples não reaplica o desconto.

## Contrato

Em `PUT /api/v1/admin/pro-licenses/:proId`, a ativação recebe `monthlyCents` bruto em centavos de real e `plan` com `label`, `childLimit` e `kind` (`standard`, `trial` ou `coupon`). Cupom exige `coupon` de 3 a 32 caracteres ASCII maiúsculos, números, hífen ou sublinhado e `discountCents` positivo até o preço integral. Teste exige preço zero. Para retirar um limite envie `plan: null`. A omissão só é aceita em contas sem histórico de planos.

A resposta, o resumo do PRO e as novas faturas usam a mensalidade líquida. A listagem administrativa inclui `linkedChildren` e `plan` da versão atual. Faturas anteriores preservam o valor original. A migração 023 guarda cada condição na chave da versão do termo. A auditoria registra a modalidade e o identificador profissional, sem gravar o código de campanha no evento.

O servidor rejeita a redução abaixo do total de vínculos não revogados. Cadastro, convite e transferência validam capacidade dentro da transação. Se a conta de destino estiver lotada, a autorização de transferência permanece disponível até expirar e o profissional anterior continua vinculado. Erros de limite, repetição de oferta e conflito de versão retornam 409. A política de preços, prazos e campanhas fica a cargo da administração.
