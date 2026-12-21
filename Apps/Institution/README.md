# FalaAtípica · Instituição

[Aplicativos](../README.md) · [Documentação](../../.docs/README.md) · [Scripts](../../scripts/README.md)

[Guia local](../../.docs/operations/operations.md) · [Política experimental](../../.docs/privacy/data.md) · [Ensaios](../../.SPRINTS/10-institution.md)

Execute `npm run ops -- start Institution` com a API v1 iniciada e a base sintética preparada. O menu usa 127.0.0.1 na porta 5174. Entre como manager-1@example.invalid ou manager-2@example.invalid com a senha local do seed. Para conferir o fluxo completo, crie uma turma, convide tutor-1@example.invalid e entre nesta mesma aplicação com a conta convidada. Selecione a criança, confira o código, a instituição e a turma antes de autorizar. Não envie o código por canais públicos.

O gestor consulta equipe e grupos. O responsável controla as matrículas que autorizou. Membros profissionais consultam o painel sem acesso a prontuários por esta aplicação. O uso do sistema e a política de agregação ainda exigem revisão antes de uso externo.

## Conferir a equipe e encontrar uma turma

O painel indica o próximo passo conforme a função. O titular convida integrantes da equipe. Titular e coordenação gerenciam grupos e enviam convites pessoais às famílias. O profissional consulta as listas. A autorização de matrícula continua com o responsável.

Abra **Equipe** para combinar a busca por nome com uma função, ou **Grupos** para combinar nome e categoria. A busca ignora acentos e diferenças de caixa. A lista mostra quantos resultados correspondem aos filtros. Os totais no seletor consideram toda a lista ativa da instituição, mesmo durante a busca. Em caso de nomes iguais, confira o identificador antes de revogar um acesso. **Limpar filtros** recupera a lista completa.

Esses filtros atuam sobre [membros e grupos autorizados](src/management/ManagementModel.ts) e não alteram os indicadores coletivos. Uma turma na lista não comprova que uma criança foi matriculada. Não há consulta de prontuário ou de crianças por turma.

### Referências consultadas em 20/12/2026

A [documentação de participantes do Moodle](https://docs.moodle.org/402/en/Enrolled_users) descreve a combinação de busca, função e grupo. A [central do Google Workspace](https://support.google.com/a/users/answer/9772903?hl=en) distingue permissões de consulta e de exportação. Nesta aplicação, a busca é local sobre as listas recebidas, sem exportação de membros e sem novos campos pessoais. A [política do produto](../../.docs/privacy/data.md) define os limites de acesso.

Execute `npm --prefix Apps/Institution test` na raiz. Há testes de filtros, homônimos, escopo de organização e permissões. O [roteiro web](../../scripts/browser/institution.cjs) cobre a busca sem resultado, a limpeza do filtro e o convite para uma turma.

## Patrocinadores

Na tela de escolha de instituição, contas de gestão podem abrir Portal do patrocinador. O portal só lista os boletins publicados para a própria conta. Não é necessário entrar em uma instituição. Uma conta de gestão também possui as capacidades normais desse papel, inclusive criar sua própria organização. A publicação não acrescenta permissões sobre a organização de terceiros.
