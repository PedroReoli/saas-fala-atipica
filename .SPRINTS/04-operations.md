# S04 · Menu do Maia e builds

[Quadro](README.md) · [Etapa anterior](03-documentation.md) · [Próxima etapa](05-api-data.md) · [Guia relacionado](../.docs/operations/operations.md)

**Objetivo** — Executar uma operação pelo CMD ou pela linha de comando na VPS com o mesmo resultado.

**Depende de** — S01–S03 e matriz de versões testadas.

**Skills sugeridas** — `automacao-local`, `ci-cd`, `testar`. Conferir o [roteador](../.agents/SKILLS-ROUTER.json) e abrir apenas as pertinentes à tarefa.

## Por onde começar

Manter os atalhos atuais durante a transição. Projetar `FalaAtipica.cmd` e o script `ops` sobre os mesmos comandos Node. Na VPS, oferecer argumentos não interativos e saída por código de processo.

## Ordem de execução

- [x] **S04.1** · Criar diagnóstico somente leitura de Node, npm, lockfiles, portas, espaço, SDKs opcionais e nomes das variáveis obrigatórias, sem mostrar os valores.
- [x] **S04.2** · Separar instalação, inicialização individual e conjunta, validação, builds, versões, logs, banco, backups, documentação e publicação. Permitir voltar e sair de qualquer submenu.
- [x] **S04.3** · Selecionar aplicação, ambiente e destino. Exibir resumo antes de executar. Desenvolvimento, homologação e produção precisam de configuração independente e nenhuma publicação implícita.
- [ ] **S04.4** · Definir builds web de Pro e site, pacote de API e perfis de Kids/Tutors para APK de teste, AAB de distribuição e iOS assinado em infraestrutura apropriada. Adicionar Institution somente após a S10.
- [x] **S04.5** · Identificar artefatos por app, plataforma, versão, SHA e ambiente. Conferir saída, integridade e código final. Mostrar o caminho absoluto ao Maia.
- [x] **S04.6** · Usar lista permitida de ações e argumentos separados. Proteger migrações, restaurações e publicação com prévia, alvo explícito e autorização. Bloquear funções ainda indisponíveis.

## Esboço do menu futuro

```text
FalaAtípica | Operações
Ambiente atual: desenvolvimento    Aplicação: nenhuma

01  Verificar ambiente            07  Gerar build
02  Instalar dependências         08  Consultar versões e artefatos
03  Iniciar conjunto local        09  Consultar logs
04  Iniciar um aplicativo         10  Backup e recuperação
05  Banco e migrações             11  Publicar versão
06  Executar validações           12  Ajuda e documentação
00  Sair
```

**Exemplo de uso pelo Maia** — escolher 07 → Kids → homologação → Android → APK. Mostrar a versão, confirmar os pré-requisitos e executar apenas o build. Ao terminar, imprimir o caminho, o tamanho e a identificação do artefato. Se faltar a ferramenta de assinatura, informar o pré-requisito sem pedir a chave no terminal. A opção 11 deve exigir outra decisão.

| Destino | Teste e homologação | Distribuição pretendida |
| --- | --- | --- |
| Kids e Tutors | Aplicativo de teste por plataforma e perfil | Android AAB e iOS assinado por aplicativo |
| Pro | Build Vite e prévia local | Pacote web estático identificado |
| Site | Exportação e verificação de rotas | Conteúdo validado de `out/` |
| API | Inicialização em base isolada e testes de contrato | Pacote de serviço identificado, migrações separadas |
| Institution | Indisponível antes da implementação | Definir o pacote conforme a decisão da S10 |

## Aceite verificável

| Cenário | Resultado a demonstrar |
| --- | --- |
| CMD em caminho com espaços | Abertura por arquivo e npm executam o mesmo comando. Cancelar não inicia processos |
| Erro de dependência ou build | Saída diferente de zero, erro útil e nenhum artefato anterior anunciado como novo |
| Linux sem interface | Ação explícita conclui sem perguntas interativas. Falta de ambiente interrompe operações sensíveis |
| Teste do Maia | Gera um build de teste, localiza o arquivo e consulta o log sem editar scripts ou publicar |

## Se houver falha

Manter os comandos antigos até comprovar paridade. Encerrar apenas processos iniciados pelo menu. Preservar artefatos anteriores e impedir uso de pacotes incompletos.

**Revisão sugerida** — Maia em Windows e operação em clone Linux isolado.

## Registro da execução

### 20/12/2026 · EM VALIDAÇÃO · Linux 65b2b1b

Codex aplicou `automacao-local` para processos, trava e diagnóstico, `subagentes` para separar builds, ambiente e inicialização, e `testar` para entradas inválidas e recuperação. Implementação em [scripts/ops](../scripts/ops), entrada [CMD](../FalaAtipica.cmd) e [guia de operação](../.docs/operations/operations.md).

- `npm run ops -- doctor` detectou porta 3001 ocupada, cinco lockfiles e ausência dos SDKs. `npm run ops -- install all` saiu 0 nos cinco pacotes. Build simultâneo foi recusado com 1. `npm run check` passou com 19 testes, incluindo 17 de operações.
- API real com PORT=18309 respondeu online. Início duplicado saiu 1. Ctrl+C liberou a porta. Kids real em clone isolado escutou só em 127.0.0.1:18377. Conjunto verificado com processos de teste em caminho com espaços, incluindo interrupção após falha. A suíte real completa não foi iniciada simultaneamente.
- `npm run ops -- build api dev server` gerou 174.479 bytes e SHA-256 b1f03d0e696dd477878ef7629875b1d40b235ea3985e8601215f171901ba06d5. Pacote equivalente da base cb465eb iniciou em cópia com dependências de execução e health 200. Exclui JSON do MVP. `npm run ops -- build Tutors dev web` gerou 3.045.086 bytes. A opção 08 reconferiu os dois. O build do Pro falhou em tipos, saiu 1 e não anunciou artefato. A opção 09 registrou a falha. A publicação saiu 1 sem efeitos.
- `npm audit --omit=dev` informou 14 alertas na API, 54 em cada Expo, 16 no Pro e 6 no site. Respectivamente 1, 3, 3, 1 e 1 críticos. São resultados por árvore de dependências. Revisar antes de distribuir.
- Perfis móveis configurados. SDKs, identificadores e assinatura pendentes. Ainda faltam Windows, operador Maia, builds nativos e saídas web dos pacotes em correção. Para retornar, preservar artifacts e usar os comandos individuais. Não há publicação automática.

## Organização dos scripts após o PR 1

As rotinas foram agrupadas em ops, checks, browser e release. O menu, a demonstração e a candidata mantêm seus comandos npm. O script de push preserva o endereço do T3 e a trava de branch. A validação do pacote da API incluiu os diretórios de domínio. Os resultados estão registrados na S02 e na S03.
