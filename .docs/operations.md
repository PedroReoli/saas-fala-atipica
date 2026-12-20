# Operação local para o Maia

[Entrada](../README.md) · [API](api.md) · [Menu planejado](../.SPRINTS/04-operations.md)

## Hoje · abrir o projeto

1. Abra o CMD na pasta que contém [package.json](../package.json). Confirme com `dir Apps`. Se estiver em outra unidade use `cd /d "CAMINHO_DO_CLONE"`, substituindo o caminho.
2. Confira `git status --short --branch`, `node --version` e `npm --version`. A [S01](../.SPRINTS/01-baseline.md) usou Linux, Node 22.23.5 e npm 10.9.9. Se faltar uma ferramenta, interrompa antes da instalação.
3. Instale somente o pacote desejado. Para a API, rode `npm --prefix Apps/api ci --include=dev`. Substitua api por Kids, Tutors, Pro ou site ao instalar os demais. Isso substitui node_modules do pacote. A opção inclui as ferramentas mesmo quando a máquina herda NODE_ENV=production.
4. Execute `npm run api` e aguarde a mensagem de inicialização. Se a porta estiver ocupada, escolha outra livre. No CMD, use `set "PORT=18301"` antes do comando. No Linux, execute `PORT=18301 npm run api`. Confira `http://127.0.0.1:18301/api/health` no exemplo. Espere status online. Um processo que terminou com erro não comprova que a API consultada é a sua.
5. Em outro terminal, defina NODE_ENV como development para os servidores locais. No CMD use `set "NODE_ENV=development"` e no Linux `export NODE_ENV=development`. Inicie um cliente por vez. Para encerrar cada processo use Ctrl+C no respectivo terminal. Confira o Git ao terminar. As escritas de demonstração alteram Apps/Mockup.

### Conexão dos clientes

Copie o modelo para .env.local no diretório do cliente e reinicie o servidor de desenvolvimento. Para a porta alternativa acima, use `http://127.0.0.1:18301/api`. O valor é incorporado ao aplicativo e precisa ser público. Use o mesmo endereço para todos os clientes.

| Pacote | Variável | Modelo |
| --- | --- | --- |
| Pro | VITE_API_BASE_URL | [Pro](../Apps/Pro/.env.example) |
| Kids e Tutors | EXPO_PUBLIC_API_BASE_URL | [Kids](../Apps/Kids/.env.example) e [Tutors](../Apps/Tutors/.env.example) |

A API escuta somente em 127.0.0.1. Em dispositivo físico, loopback aponta para o próprio dispositivo. Não use túneis públicos para o MVP. Para limitar o Expo à máquina local use `npm --prefix Apps/Kids run web -- --localhost` ou `npm --prefix Apps/Tutors run web -- --localhost`. Para o site use `npm --prefix Apps/site run dev -- -H 127.0.0.1`.

## Comandos atuais na raiz

| Quero… | Executar | Conferir |
| --- | --- | --- |
| API com reinício em desenvolvimento | `npm run api:dev` | [Health](http://127.0.0.1:3001/api/health) retorna `status` igual a `online` na porta padrão |
| API simples | `npm run api` | [Swagger UI](http://127.0.0.1:3001/api/docs) e [JSON](http://127.0.0.1:3001/api/docs.json) |
| Pro | `npm run pro` | URL do Vite, login e carregamento de pacientes sintéticos |
| Kids ou Tutors | `npm run kids` ou `npm run tutors` | Selecionar destino no Expo. Abrir um por vez se houver conflito de porta |
| Aplicativo móvel no navegador | `npm --prefix Apps/Kids run web` ou `npm --prefix Apps/Tutors run web` | Verificar interações novamente no dispositivo |
| Site | `npm run site` | URL informada pelo Next.js, página inicial e /aplicacoes/ |

## Builds e validação

| Pacote | Comandos declarados na raiz | Saída esperada |
| --- | --- | --- |
| Pro | `npm --prefix Apps/Pro run lint` e `npm --prefix Apps/Pro run build` | `Apps/Pro/dist/` após TypeScript e Vite. Conferir com `npm --prefix Apps/Pro run preview` |
| Site | `npm --prefix Apps/site run lint`, `npm run build:site` e `npm --prefix Apps/site run verify-build` | `Apps/site/out/` pela [configuração de exportação](../Apps/site/next.config.ts) |
| Kids e Tutors | Scripts `android`, `ios` e `web` de cada pacote iniciam o Expo | Sem perfil de distribuição verificado |
| API | `npm --prefix Apps/api test` contém falha intencional | Teste de log via Node no [README](../README.md) |

O site usa apenas a árvore `Apps/site`. O build do MVP falhou na pré-renderização e o do Pro falhou na checagem de tipos. Consulte a [matriz](../.SPRINTS/01-baseline.md) antes de reutilizar artefatos. A rota de build a verificar é `next build` com a exportação configurada. O script legado `export` e o servidor `start` não foram homologados para esse formato. Verifique o [modelo de ambiente](../Apps/site/env.example) sem preencher credenciais privadas em variáveis públicas. Não envie formulários em testes de navegação.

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
git switch codex/fala-atipica-product
git log -1 --oneline
git status --short --branch
```

O clone inclui regras e skills. Abra `.SPRINTS/context.md`. No Linux, respeite a caixa de `Apps/Pro` e `Apps/api`. O clone não provisiona serviços. Dados privados, segredos e chaves de assinatura devem ser provisionados fora do Git por ambiente. Arquivos legados já rastreados exigem revisão independente. Não abra portas ou inicie o MVP como serviço público.

O menu futuro terá comandos Node reutilizáveis no Linux e entrada CMD no Windows. Builds, publicação e migrações serão operações separadas. Critérios em [S04](../.SPRINTS/04-operations.md) e [S12](../.SPRINTS/12-release.md).
