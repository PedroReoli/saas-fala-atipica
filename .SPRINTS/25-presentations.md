# Apresentações e preparação para testes · 27/12/2026

[Retomada](context.md) · [Quadro](README.md) · [Etapa anterior](24-pilot.md)

## Escopo

- [Quatro apresentações de sete slides](../.docs/product/apresentacoes.md), com foto da apresentação no UniFOA, telas de demonstração, exemplos, referências, navegação por teclado, gesto e botões, retomada por fragmento de URL, movimento reduzido e versão para impressão. O site apresenta o papel da API, dos quatro aplicativos e da administração.
- [Kids](../.docs/product/universo.md) com frases associadas a pictogramas, leitura sob demanda, ampliação dos cartões, história e brincadeira com vocabulário escolhido na sessão.
- [PRO](../.docs/product/acompanhamento.md) com montagem de pranchas, fichas para impressão, orientação editável, totais mensais e revisão entre profissionais autorizados. A família mantém o controle da configuração local.
- [Admin](../.docs/admin/central.md) com diagnóstico baseado nos sinais disponíveis. [Exercício de descarte e resposta a incidentes](../.docs/privacy/piloto.md) para homologação fictícia.

## Ensaios locais

A revisão de trabalho parte de 0870a57 com as alterações desta etapa. Os ensaios usaram perfis fictícios e bancos isolados. Nenhuma exportação Expo, publicação, alteração de ambiente real ou contato externo.

- API em série, a partir de Apps/api, com `NODE_ENV=test node --test --test-concurrency=1 test/*.test.js`. Passaram 117 testes sem falha nem cancelamento. A carga local registrou 48 leituras, 48 gravações com repetição, 24 rodadas distintas e uma recusa, com 97 correlações. Para oito requisições simultâneas, p95 de 325 ms nesta execução. Não extrapolar para a VPS.
- Passaram oito testes de recuperação, cópia cifrada e monitoramento, e 13 de controle e planejamento Docker em isolamento. A configuração passou em `./fala check`. O diagnóstico `./fala doctor` não acessou o Engine. O ensaio real de volumes, imagens, reinício, TLS, WSS e retorno de versão permanece em aberto.
- O teste de fila simulou 90 rodadas em dias distintos, perda de recibo e retomada após reinício com a mesma identidade, preservando a fila de outra conta. A simulação usa transporte e armazenamento substitutos. Não mede bateria ou persistência real após 90 dias.
- Admin validado com lint, tipos, build e inspeção do diagnóstico em Chromium a 320 e 1280 px. PRO validado com lint, tipos, build e jornada de acompanhamento com API em memória. O cenário interceptou a impressão para conferir um cartão, a biblioteca, a prancha e o relatório, sem imprimir em equipamento físico. Kids passou no TypeScript e nos testes de regras.
- O primeiro build do site identificou navegação interna fora do componente Link. A primeira verificação de slides não decodificava o caminho gerado pelo Next para a rota dinâmica. Ambas foram corrigidas. Os quatro testes de publicação conferem a lista de canônicas e a ausência de indexação sem origem. A validação usa o build do site, sem instalar serviço.
- Sem aprovação de produção. Ainda é preciso revisar a procedência das fotografias legadas, testar o Android com pessoas e aparelhos representativos, validar a comunicação com especialistas e responsáveis, decidir retenção e permissões, formalizar suporte e licenciamento e conferir distribuição. A avaliação clínica depende de evidência própria.

## Matriz de validação

| Pacote | Testes aprovados | Escopo |
| --- | ---: | --- |
| API | 117 | Conjunto integral, execução em série |
| Kids | 89 | Jogos, personalização, sincronização e armazenamento |
| Tutors | 34 | Jornadas familiares e integração local |
| PRO | 36 | Plano, pranchas, relatórios e registros |
| Institution | 5 | Regras e contratos institucionais |
| Admin | 9 | Operação, triagem e controles |
| Site | 4 | Metadados e publicação estática |

Total de 294 testes dos pacotes, sem somar os ensaios de navegador ou de infraestrutura. Passaram também os 31 testes do repositório e as verificações de documentação, arquitetura e diff. O arquivo histórico de análise de usabilidade continua sinalizado por tamanho. A exportação do site produziu 16 rotas e página 404. O [gerador local](../scripts/browser/slides.cjs) validou conteúdo, retomada, navegação e contagem de sete páginas em cada PDF. Arquivos de saída são artefatos locais, fora do Git.

O Chromium 157 percorreu as 16 rotas e o erro 404 em 320, 390, 768 e 1440 px com recarga, teclado, verificação de links, movimento reduzido, 33 imagens e axe automatizado. Os quatro percursos passaram também em tela cheia e com gesto horizontal simulado. A inspeção visual incluiu as aberturas do projeto a 320 px, famílias a 390 px e psicólogos a 1440 px. Não houve teste em Android real nem avaliação de leitores de tela.
