# Aplicativos e serviços

[Início](../README.md) · [Arquitetura](../.docs/engineering/architecture.md) · [Demonstração integrada](../.docs/operations/laboratorio.md)

Cada pacote executável tem dependências e configuração próprias. Abra o guia do pacote para rodar uma tela isolada ou use a demonstração para conferir a jornada entre perfis.

| Pacote | Onde alterar | Regra de referência |
| --- | --- | --- |
| [Kids](Kids/README.md) | [Jogos](Kids/src/games), [avatar](Kids/src/avatar), [mapa](Kids/src/world), [sincronização](Kids/src/sync) | [Personalização](../.docs/product/universo.md) |
| [Tutors](Tutors/README.md) | [Família](Tutors/src/family) e [navegação](Tutors/src/navigation) | [Rotina e privacidade](../.docs/product/familia.md) |
| [PRO](Pro/README.md) | [Acompanhamento](Pro/src/clinical) e [licença](Pro/src/license) | [Oficina](../.docs/product/studio.md) |
| [Institution](Institution/README.md) | [Painéis](Institution/src/dashboard), [gestão](Institution/src/management) e [reservas](Institution/src/resources) | [Recursos](../.docs/product/recursos.md) |
| [Admin](Admin/README.md) | [Acesso](Admin/src/access), [operação](Admin/src/operations) e [comercial](Admin/src/commerce) | [Central](../.docs/admin/central.md) |
| [API](api/README.md) | [Composição](api/server.js), [domínios](api/README.md#domínios-da-api) e [migrações](api/migrations) | [Contrato HTTP](../.docs/api/api.md) |
| [Site](site/README.md) | [Páginas públicas](site/src/app) | [Interface e conteúdo](../.docs/product/design.md) |

[shared/web](shared/web) reúne componentes e transporte HTTP reutilizados por PRO, Admin e Institution. Uma tela específica permanece no aplicativo que a utiliza.
