# S04 · Menu do Maia e builds

[Quadro](README.md) · [Etapa anterior](03-documentation.md) · [Próxima etapa](05-api-data.md) · [Guia relacionado](../.docs/operations.md)

**Objetivo** — Executar uma operação pelo CMD ou pela linha de comando na VPS com o mesmo resultado.

**Depende de** — S01–S03 e matriz de versões testadas.

**Skills sugeridas** — `automacao-local`, `ci-cd`, `testar`. Conferir o [roteador](../.agents/SKILLS-ROUTER.json) e abrir apenas as pertinentes à tarefa.

## Por onde começar

Manter os atalhos atuais durante a transição. Projetar `FalaAtipica.cmd` e o script `ops` sobre os mesmos comandos Node. Na VPS, oferecer argumentos não interativos e saída por código de processo.

## Ordem de execução

- [ ] **S04.1** · Criar diagnóstico somente leitura de Node, npm, lockfiles, portas, espaço, SDKs opcionais e nomes das variáveis obrigatórias, sem mostrar os valores.
- [ ] **S04.2** · Separar instalação, inicialização individual e conjunta, validação, builds, versões, logs, banco, backups, documentação e publicação. Permitir voltar e sair de qualquer submenu.
- [ ] **S04.3** · Selecionar aplicação, ambiente e destino. Exibir resumo antes de executar. Desenvolvimento, homologação e produção precisam de configuração independente e nenhuma publicação implícita.
- [ ] **S04.4** · Definir builds web de Pro e site, pacote de API e perfis de Kids/Tutors para APK de teste, AAB de distribuição e iOS assinado em infraestrutura apropriada. Adicionar Institution somente após a S10.
- [ ] **S04.5** · Identificar artefatos por app, plataforma, versão, SHA e ambiente. Conferir saída, integridade e código final. Mostrar o caminho absoluto ao Maia.
- [ ] **S04.6** · Usar lista permitida de ações e argumentos separados. Proteger migrações, restaurações e publicação com prévia, alvo explícito e autorização. Bloquear funções ainda indisponíveis.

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

Usar o [modelo de evidência](README.md#registro-de-evidência). Sem evidência de execução desta etapa.
