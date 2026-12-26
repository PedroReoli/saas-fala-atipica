# Documentação do FalaAtípica

[Início](../README.md) · [Aplicativos](../Apps/README.md) · [Scripts](../scripts/README.md) · [Infraestrutura](../deploy/README.md) · [Andamento](../.SPRINTS/context.md)

[Pesquisa, referências e limites das evidências](references/README.md)

## Primeira visita

Para desenvolvimento assistido, consulte o [roteiro por tarefa](engineering/agents.md).

1. Entenda [quem usa o produto](product/product.md) e [como as aplicações se comunicam](engineering/architecture.md).
2. Prepare o [ambiente local](operations/operations.md) e abra a [demonstração com dados fictícios](operations/laboratorio.md).
3. Antes de alterar uma integração, confira o [contrato da API](api/api.md) e os [limites de acesso](privacy/data.md).

## Índices por assunto

| Seção | O que você encontra |
| --- | --- |
| [Produto e jornadas](product/README.md) | Kids, Tutors, PRO, Institution, identidade visual e acompanhamento |
| [Administração e licenças](admin/README.md) | Central do Admin, dispositivos, planos profissionais e comercial |
| [API e integração](api/README.md) | Swagger, eventos, compatibilidade e transição do MVP |
| [Engenharia e arquitetura](engineering/README.md) | Fronteiras, convenções ReoliCode e verificação estrutural |
| [Privacidade e segurança](privacy/README.md) | Dados, avaliação de impacto, MFA, custódia e auditoria |
| [Desenvolvimento e operação](operations/README.md) | Instalação local, laboratório, monitoramento e backups |
| [Infraestrutura e versões](release/README.md) | Docker, homologação, prontidão, inventário e retorno de versão |

## Estado do projeto

Consulte as [pendências](../TODO.md) e o [quadro de etapas](../.SPRINTS/README.md) para acompanhar a execução. O [acervo do MVP](../.old-archives/README.md) preserva versões antigas. Cada resultado de teste vale para a revisão indicada na evidência.

Ao acrescentar um guia, inclua o link no índice da seção e um caminho de volta no início da página. Execute `npm run check:docs` na raiz.
