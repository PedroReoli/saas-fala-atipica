# Operação local para o Maia

[Entrada](../README.md) · [API](api.md) · [Menu planejado](../.SPRINTS/04-operations.md)

## Hoje · abrir o projeto

1. Abra o CMD na pasta que contém [package.json](../package.json). Confirme com `dir Apps`. Se estiver em outra unidade use `cd /d "CAMINHO_DO_CLONE"`, substituindo o caminho.
2. Confira `git status --short --branch`, `node --version` e `npm --version`. Se faltar um comando, registre a dependência ausente. A combinação suportada ainda será fixada na S01.
3. Para os cinco pacotes, use `npm run install:all`. O instalador segue a ordem API, Kids, Pro, Tutors e site. Se parar, inspecione o primeiro erro. Para testar só um pacote em clone limpo, por exemplo, `npm --prefix Apps/Pro ci` usa seu lockfile e substitui as dependências instaladas desse pacote.
4. Inicie um processo por terminal. Use os endereços impressos no terminal. Encerre o processo daquele terminal com **Ctrl+C**.
5. Ao terminar, confira `git status --short`. A API altera os JSON da demonstração. Não publique essas mudanças como parte de uma correção.

## Comandos atuais na raiz

| Quero… | Executar | Conferir |
| --- | --- | --- |
| API com reinício em desenvolvimento | `npm run api:dev` | [Health](http://localhost:3001/api/health) retorna `status` igual a `online` na porta padrão |
| API simples | `npm run api` | [Swagger UI](http://localhost:3001/api/docs) e [JSON](http://localhost:3001/api/docs.json) |
| Pro | `npm run pro` | URL do Vite, login e carregamento de pacientes sintéticos |
| Kids ou Tutors | `npm run kids` ou `npm run tutors` | Selecionar destino no Expo. Abrir um por vez se houver conflito de porta |
| Aplicativo móvel no navegador | `npm --prefix Apps/Kids run web` ou `npm --prefix Apps/Tutors run web` | Verificar interações novamente no dispositivo |
| Site | `npm run site` | URL informada pelo Next.js, página inicial e /aplicacoes/ |

Os atalhos `kids:t` e `tutors:t` abrem túnel do Expo. Não publicam a API local automaticamente. Evite exposição externa do MVP. Em dispositivo físico, localhost aponta para o próprio dispositivo. Verifique a configuração de [Kids](../Apps/Kids/src/config/api.ts), [Tutors](../Apps/Tutors/src/config/api.ts) e [Pro](../Apps/Pro/src/config/api.ts). Ainda há endereços fixos. Teste somente em rede isolada.

## Builds e validação

| Pacote | Comandos declarados na raiz | Saída esperada |
| --- | --- | --- |
| Pro | `npm --prefix Apps/Pro run lint` e `npm --prefix Apps/Pro run build` | `Apps/Pro/dist/` após TypeScript e Vite. Conferir com `npm --prefix Apps/Pro run preview` |
| Site | `npm --prefix Apps/site run lint`, `npm run build:site` e `npm --prefix Apps/site run verify-build` | `Apps/site/out/` pela [configuração de exportação](../Apps/site/next.config.ts) |
| Kids e Tutors | Scripts `android`, `ios` e `web` de cada pacote iniciam o Expo | Sem perfil de distribuição verificado |
| API | `npm --prefix Apps/api test` contém falha intencional | Sem suíte funcional ou compilação declarada |

O site usa a árvore `Apps/site`. A pasta `site` da raiz contém resíduos antigos. A rota de build a verificar é `next build` com a exportação configurada. O script legado `export` e o servidor `start` não foram homologados para esse formato. Verifique o [modelo de ambiente](../Apps/site/env.example) sem preencher credenciais privadas em variáveis públicas. Não envie formulários em testes de navegação.

## Diagnóstico rápido

| Sintoma | Próxima verificação segura |
| --- | --- |
| Porta ocupada | Conferir se já há uma API ativa. Parar apenas o processo iniciado para o teste |
| Pro abre e a conexão falha | Testar health e conferir endereço da API. A tela pode apresentar exemplos |
| Aplicativo abre, mas o progresso não chega | Comparar a criança e a rodada em cada cliente, conferir o acesso ao host e o estado de sincronização |
| Falha na instalação | Guardar pacote, versão de Node/npm, primeiro erro e código de saída. Não apagar lockfiles para contornar o erro |
| Build incompleto | Registrar comando e diretório. Verificar data e conteúdo do artefato antes de reutilizá-lo |

## Clone na VPS · documentação e código

```sh
git clone https://github.com/PedroReoli/saas-fala-atipica.git
cd saas-fala-atipica
git log -1 --oneline
git status --short --branch
```

O clone inclui regras e skills. Abra `.SPRINTS/context.md`. No Linux, respeite a caixa de `Apps/Pro` e `Apps/api`. O clone não provisiona serviços. Dados privados, segredos e chaves de assinatura devem ser provisionados fora do Git por ambiente. Arquivos legados já rastreados exigem revisão independente. Não abra portas ou inicie o MVP como serviço público.

O menu futuro terá comandos Node reutilizáveis no Linux e entrada CMD no Windows. Builds, publicação e migrações serão operações separadas. Critérios em [S04](../.SPRINTS/04-operations.md) e [S12](../.SPRINTS/12-release.md).
