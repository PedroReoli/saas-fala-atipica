# FalaAtípica · Pro

[Aplicativos](../README.md) · [Documentação](../../.docs/README.md) · [Scripts](../../scripts/README.md)

Painel web para profissionais em React, TypeScript e Vite.

A partir da raiz, siga o [guia de instalação](../../.docs/operations/operations.md) e execute `npm run pro`. Para testar a integração, inicie `npm run api` em outro terminal.

[Painel](src/clinical/Dashboard.tsx) · [Anotações](src/clinical/Notes.tsx) · [Relatórios](src/clinical/Reports.tsx)

## Verificação local

Abrir um paciente, registrar uma nota sintética e conferir se persiste ao reabrir. Uma gravação exige confirmação da API e releitura. Para reproduzir o ensaio, consulte a ficha abaixo. As dependências da API são necessárias nos testes.

[Etapa de evolução](../../.SPRINTS/09-pro.md) · [Índice de documentação](../../.docs/README.md)

## Devolutiva para a família

Após concluir o atendimento, abra **Relatórios**, escolha **Criar relatório** e mantenha o texto livre ou selecione um [modelo por área](src/clinical/ReportModels.ts). Escolha um tópico, ajuste o título, escreva o que observou e use **Incluir tópico no resumo**. Repita na ordem desejada. É possível combinar áreas, editar o resultado e retirar uma parte diretamente no resumo. O limite é de 4.000 caracteres, com mais 2.000 para orientação opcional.

O profissional revisa a prévia e salva uma versão privada. Para compartilhar, escolhe um responsável vinculado e confirma o texto e o destinatário. Corrigir exige motivo, torna a nova versão privada e requer novo compartilhamento. As perguntas de apoio e a seleção da área ficam no editor. A API recebe o resumo conforme o [contrato de relatórios](src/clinical/ReportsData.ts). A marca de revisão é um controle da interface, sem registro de assinatura profissional.

O modelo não interpreta jogos, não propõe diagnóstico e não preenche o resumo com a nota privada. A devolutiva da família não substitui laudo, prontuário ou documento profissional formal. Antes de liberar, confira se o texto inclui só o que a família pode receber.

### Referências de desenho consultadas em 20/12/2026

| Área | Decisão de produto e fonte |
| --- | --- |
| Psicologia | Separar o objetivo combinado da participação observada, com revisão da finalidade e do conteúdo. [Resolução CFP 06/2019 comentada](https://site.cfp.org.br/wp-content/uploads/2019/09/Resolu%C3%A7%C3%A3o-CFP-n-06-2019-comentada.pdf) |
| Fonoaudiologia | Descrever situação, formas de expressão e apoio usado, sem inferir achados do desempenho no aplicativo. [Resolução CFFa 645/2021](https://www.fonoaudiologia.org.br/resolucoes/resolucoes_html/CFFa_N_645_21.htm) |
| Terapia ocupacional | Relacionar uma tarefa da rotina à participação e às adaptações do ambiente. [AOTA sobre ocupações e atividades cotidianas](https://www.aota.org/practice/domain-and-process/occupations-everyday-activities) |
| Pedagogia e psicopedagogia | Distinguir a produção em uma atividade das estratégias de aprendizagem e da mediação. [Documentação pedagógica da rede de Suzano](https://sme.suzano.sp.gov.br/sme/downloads/Documentacao_Pedagogica_Planejar_Registrar_e_Acompanhar_Final.pdf#page=68) |

A [documentação do SimplePractice](https://support.simplepractice.com/hc/en-us/articles/360034957931-Comparing-SimplePractice-features-by-plan) descreve modelos personalizáveis para profissionais. No Pro, os tópicos são opcionais e o texto é editável por atendimento. As referências orientam escolhas de interface. A adequação para uso profissional ainda depende de revisão pelas áreas envolvidas.

Para verificar, execute `npm --prefix Apps/Pro test` na raiz. O [roteiro web](../../scripts/browser/pro.cjs) verifica tópico personalizado, prévia, revisão, destinatário e separação da nota privada.
