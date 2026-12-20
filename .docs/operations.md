# Operação local para o Maia

[Entrada](../README.md) · [API](api.md) · [Testes do menu](../.SPRINTS/04-operations.md)

## Menu do Maia

Na raiz do clone, abra [FalaAtipica.cmd](../FalaAtipica.cmd) ou execute `npm run ops`. Confira o resumo e responda **s** para executar. Enter cancela a confirmação. Nos submenus, 00 volta ao início e S encerra.

1. Em **01**, confira dependências, portas e espaço. Se a porta 3001 estiver ocupada, defina PORT como no roteiro abaixo antes de abrir o menu.
2. Em **02**, escolha um pacote ou Todos. A instalação usa o lockfile e substitui node_modules de cada pacote selecionado.
3. Antes de abrir a API, entre em **05**, escolha **02** para inicializar o banco local e confirme o destino. A opção **01** confere a base. A carga de demonstração em **03** é opcional e exige uma base vazia.
4. Use **04** para abrir só a API e **03** para iniciar o conjunto. As portas são 3001 (API), 5173 (Pro), 5174 (Institution), 8081 (Kids), 8082 (Tutors) e 3000 (site). O conjunto precisa de todas livres. Ctrl+C encerra os processos iniciados. Metro roda sem recarga automática.
5. Em **06**, escolha Repositório para verificar links, comandos, catálogo e operações. A validação de aplicativos exige dependências instaladas e para no primeiro erro.
6. Em **07**, escolha api, Desenvolvimento e Pacote do servidor. Após confirmar, procure a pasta payload no caminho impresso. **08** reconfere tamanho e SHA-256. **09** mostra as últimas 20 operações registradas em artifacts/operations.jsonl. A lista contém instalações, validações, builds e operações de escrita confirmadas, sem o conteúdo das respostas da API.
7. Em **10**, crie uma cópia verificada ou escolha pela data e nome uma cópia para restaurar separadamente. **11** mantém a publicação bloqueada. **12** mostra ajuda. Nenhum build publica arquivos.

### Automação

```sh
npm run ops -- doctor
npm run ops -- install api
npm run ops -- database init
npm run ops -- database init --confirm
npm run ops -- database status
npm run ops -- start api
npm run ops -- check repo
npm run ops -- build api dev server
npm run ops -- versions
npm run ops -- logs
```

Encerre o servidor antes de seguir no mesmo terminal. `npm run install:all` instala todos os pacotes em sequência. Os nomes distinguem maiúsculas e minúsculas. Use api com server e Pro, Institution, Kids, Tutors e site com web. Os ambientes dev, staging e production identificam o pacote. Pro, Institution e Expo usam FALA_API_URL_DEV, FALA_API_URL_STAGING ou FALA_API_URL_PRODUCTION conforme o ambiente. Em dev a origem padrão termina em 127.0.0.1:3001/api. Nos demais ambientes, informe HTTPS com caminho /api. A API atual é exclusiva de desenvolvimento e testes locais. Uma etiqueta de build não libera seu uso em produção. O site é estático.

Em [Kids](../Apps/Kids/eas.json) e [Tutors](../Apps/Tutors/eas.json) há perfis EAS para development, staging e production. Os dois primeiros selecionam APK, o último AAB. No iOS, development usa simulador. Provisionar EXPO_PUBLIC_API_BASE_URL no ambiente correspondente. O menu bloqueia destinos nativos até integrar os identificadores, SDKs, assinatura e infraestrutura de build. A pasta artifacts é local. Para voltar a uma saída anterior, confira a integridade em 08 antes de selecionar o pacote por revisão. Um manifesto local não comprova autoria.

Se uma interrupção deixar artifacts/operation.lock, verifique se o PID indicado ainda está ativo e se algum instalador ou build continua em andamento. Só remova o arquivo de trava quando a operação estiver encerrada.

## Banco local e recuperação

Use dados sintéticos. A API usa SQLite em `Apps/api/.local/fala.sqlite`. O menu define `NODE_ENV=development` ao iniciar o servidor. A base precisa existir antes da primeira execução. O comando `database init` apresenta o destino e `database init --confirm` aplica as migrações pendentes. Crie uma cópia antes de atualizar uma base já utilizada. A abertura da API também confere as migrações e aplica as pendentes.

Para testar perfis fictícios, defina `FALA_DEMO_PASSWORD` no ambiente do processo antes de abrir o menu. Use uma senha temporária exclusiva de 12 a 256 caracteres. Nunca a inclua nos argumentos do comando. Em uma base vazia, a opção **05 → 03** cria duas famílias. Os endereços seguem os padrões `kid-1@example.invalid`, `tutor-1@example.invalid`, `pro-1@example.invalid` e `manager-1@example.invalid`. Troque o 1 por 2 para o segundo conjunto. Retire a variável do ambiente após a carga e antes de iniciar outros processos.

A linha de comando aceita os mesmos procedimentos. As operações de escrita exigem `--confirm` no final. Sem a opção, o comando mostra a prévia e termina sem gravar. A consulta `database status` informa versão, integridade e contagens sem aplicar migrações.

```sh
npm run ops -- database seed
npm run ops -- database seed --confirm
npm run ops -- backup create
npm run ops -- backup create --confirm
```

O backup registra o estado confirmado e confere a integridade do SQLite, as chaves estrangeiras e as contagens. Guarde o nome completo `fala-<UUID>-<SHA256>.sqlite` exibido na pasta `backups/`. Para ensaiar a recuperação, substitua NOME_DO_ARQUIVO pelo nome completo sem o diretório.

```sh
npm run ops -- backup restore NOME_DO_ARQUIVO
npm run ops -- backup restore NOME_DO_ARQUIVO --confirm
```

A recuperação confere o SHA-256, valida a estrutura, invalida as sessões e os convites pendentes e reconcilia as contagens na cópia. O resultado fica em `Apps/api/.local/restaurado-<UUID>.sqlite`. Um destino existente bloqueia a operação. A API continua apontando para `fala.sqlite`. Se a base original estiver danificada, suspenda as escritas, preserve o arquivo e verifique a cópia em ambiente isolado antes de decidir a troca. A ferramenta não promove a cópia automaticamente.

O procedimento exige um sistema de arquivos com suporte a links físicos. As cópias locais não têm criptografia própria. Restrinja o acesso ao diretório. O resumo SHA-256 ajuda a detectar corrupção acidental. Para dados reais, continuam pendentes a proteção das cópias, a verificação de origem, a retenção e a revisão dos acessos revogados desde a cópia.

## Abertura manual

1. Abra o CMD na pasta que contém [package.json](../package.json). Confirme com `dir Apps`. Se estiver em outra unidade use `cd /d "CAMINHO_DO_CLONE"`, substituindo o caminho.
2. Confira `git status --short --branch`, `node --version` e `npm --version`. A [S01](../.SPRINTS/01-baseline.md) usou Linux, Node 22.23.5 e npm 10.9.9. Se faltar uma ferramenta, interrompa antes da instalação.
3. Instale somente o pacote desejado. Para a API, rode `npm --prefix Apps/api ci --include=dev`. Substitua api por Kids, Tutors, Pro, Institution ou site ao instalar os demais. Isso substitui node_modules do pacote. A opção inclui as ferramentas mesmo quando a máquina herda NODE_ENV=production.
4. Inicialize pelo menu **05** ou pelo procedimento acima. No CMD, use `set "NODE_ENV=development"`. No Linux, use `export NODE_ENV=development`. Execute `npm run api` e aguarde a mensagem de inicialização. Se a porta estiver ocupada, escolha outra livre. No CMD, use `set "PORT=18301"` antes do comando. No Linux, execute `PORT=18301 npm run api`. Confira `http://127.0.0.1:18301/api/health` no exemplo. Espere status online. Um processo que terminou com erro não comprova que a API consultada é a sua.
5. Em outro terminal, defina NODE_ENV como development para os servidores locais. No CMD use `set "NODE_ENV=development"` e no Linux `export NODE_ENV=development`. Inicie um cliente por vez. Para encerrar cada processo use Ctrl+C no respectivo terminal. Confira o Git ao terminar. O banco local e as cópias ficam fora do Git.

### Conexão dos clientes

Os contratos de negócio mudaram para `/api/v1`. Consulte a [transição do MVP](migration.md) antes de interpretar uma resposta local como integração concluída. Para iniciar clientes manualmente, copie o modelo para .env.local no diretório do cliente e reinicie o servidor de desenvolvimento. Para a porta alternativa acima, use `http://127.0.0.1:18301/api`. O valor é incorporado ao aplicativo e precisa ser público. Use o mesmo endereço para todos os clientes.

| Pacote | Variável | Modelo |
| --- | --- | --- |
| Pro e Institution | VITE_API_BASE_URL | Mesmo [modelo do Pro](../Apps/Pro/.env.example) nos dois diretórios |
| Kids e Tutors | EXPO_PUBLIC_API_BASE_URL | [Kids](../Apps/Kids/.env.example) e [Tutors](../Apps/Tutors/.env.example) |

A API escuta somente em 127.0.0.1. Em dispositivo físico, loopback aponta para o próprio dispositivo. Não use túneis públicos para o MVP. Use a opção 04 para limitar a escuta do Metro ao loopback. O sinalizador --localhost isolado pode apenas alterar a URL anunciada. Para o site use `npm --prefix Apps/site run dev -- -H 127.0.0.1`.

## Comandos atuais na raiz

| Quero… | Executar | Conferir |
| --- | --- | --- |
| API com reinício em desenvolvimento | `npm run api:dev` | [Health](http://127.0.0.1:3001/api/health) retorna `status` igual a `online` na porta padrão |
| API simples | `npm run api` | [Swagger UI](http://127.0.0.1:3001/api/docs) e [JSON](http://127.0.0.1:3001/api/docs.json) |
| Pro | `npm run pro` | URL do Vite, login e carregamento de pacientes sintéticos |
| Kids ou Tutors | `npm run kids` ou `npm run tutors` | Selecionar destino no Expo. Abrir um por vez se houver conflito de porta |
| Aplicativo móvel no navegador | `npm --prefix Apps/Kids run web` ou `npm --prefix Apps/Tutors run web` | Verificar interações novamente no dispositivo |
| Institution | `npm run ops -- start Institution` | Equipe da organização selecionada em 5174 |
| Site | `npm run site` | URL informada pelo Next.js, página inicial e /aplicacoes/ |

## Builds e validação

| Pacote | Comandos declarados na raiz | Saída esperada |
| --- | --- | --- |
| Pro | `npm --prefix Apps/Pro run lint` e `npm --prefix Apps/Pro run build` | `Apps/Pro/dist/` após TypeScript e Vite. Conferir com `npm --prefix Apps/Pro run preview` |
| Site | `npm --prefix Apps/site run lint`, `npm run build:site` e `npm --prefix Apps/site run verify-build` | `Apps/site/out/` pela [configuração de exportação](../Apps/site/next.config.ts) |
| Kids e Tutors | Scripts `android`, `ios` e `web` de cada pacote iniciam o Expo | Sem perfil de distribuição verificado |
| API | `npm --prefix Apps/api test` | Testes Node com bases sintéticas, incluindo recuperação em diretório temporário |

O site usa apenas a árvore `Apps/site`. A exportação estática é produzida por `next build`. O pacote usa uma fonte local. Sem uma origem HTTPS de publicação, o HTML inclui noindex e o sitemap não lista endereços. Consulte o [guia do site](../Apps/site/README.md). Nenhum teste envia mensagens ou formulários.

## Diagnóstico rápido

| Sintoma | Próxima verificação segura |
| --- | --- |
| Porta ocupada | Conferir se já há uma API ativa. Parar apenas o processo iniciado para o teste |
| Pro abre e a conexão falha | Testar health e conferir endereço da API. Verificar o vínculo e repetir a leitura após a recuperação |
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

## Coordenação institucional

O menu detecta [Institution](../Apps/Institution/README.md) em instalação, inicialização, verificação e build. Use `npm run ops -- build Institution dev web`. No servidor de desenvolvimento, só habilite FALA_SYNTHETIC_REPORTS=1 em uma base de demonstração descartável. Sem essa opção o relatório permanece oculto. Uma restauração em arquivo separado também descarta convites institucionais sem aceite.

## Reproduzir a candidata de desenvolvimento

Use um clone limpo da revisão indicada no [relatório](release.md), Node 22.23.5 e npm 10.9.9. Reserve 18309, 8081, 8082 e 5173 em loopback. A exportação do site usa outra porta livre. Instale Chromium pelo Playwright em um ambiente com as bibliotecas de sistema disponíveis. Se já existir um executável compatível, defina CHROME com o caminho absoluto e pule a instalação do navegador.

```sh
npm run ops -- install all
npm --prefix scripts/browser ci --include=dev
npm --prefix scripts/browser exec -- playwright install chromium
npm run candidate
npm run ops -- versions
```

A [verificação local](../scripts/verify-candidate.mjs) exige Git limpo, usa NODE_ENV=test para os testes, fixa FALA_API_URL_DEV em http://127.0.0.1:18309/api e desativa a origem pública do site e a opção geral de relatórios sintéticos. Ela confere o repositório, executa os scripts por pacote, testa o protótipo, gera seis saídas, instala uma cópia da API em diretório temporário, abre as telas no Chromium e reconfere os seis manifestos. Os bancos dos roteiros são descartáveis. Não abra o menu em paralelo. Uma falha pode deixar pacotes individuais sem o arquivo final artifacts/candidate-*.json.

O pacote do servidor contém fontes e lockfile. Para executá-lo como processo é preciso instalar dependências de execução e preparar uma base sintética compatível em .local/fala.sqlite. O [teste da distribuição](../scripts/check-server-package.mjs) abre a API em memória sem copiar a base do operador. Os builds web da candidata apontam para a porta de ensaio. Para usar outra porta, gere novos builds com a configuração correspondente. Abrir index.html diretamente não reproduz o servidor web do ensaio.

A [CI](../.github/workflows/candidate.yml) também exige auditoria sem vulnerabilidades altas ou críticas. Para repetir essa verificação separada em Bash, use o trecho abaixo. Uma falha do registro npm também exige investigação.

```sh
failed=0
for package in Apps/{api,Pro,Institution,Kids,Tutors,site} scripts/browser; do
  npm --prefix "$package" audit --include=dev --audit-level=high || failed=1
done
test "$failed" = 0
```

Confira as condições de [interrupção e recuperação](release.md) e o [monitor de saúde](monitor.md). A rotina termina na geração de pacotes locais. Não existe promoção automática de ambiente.
