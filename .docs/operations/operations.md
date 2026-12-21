# Operação local para o Maia

[Documentação](../README.md) / [Desenvolvimento e operação](README.md)

<details>
<summary>Nesta página</summary>

- [Simular a API sem banco persistente](#simular-a-api-sem-banco-persistente)
- [Instalação isolada](#instalação-isolada)
- [Atalhos no T3](#atalhos-no-t3)
- [Menu do Maia](#menu-do-maia)
- [Banco local e recuperação](#banco-local-e-recuperação)
- [Backup cifrado e ensaio de recuperação](#backup-cifrado-e-ensaio-de-recuperação)
- [Versões dos aplicativos](#versões-dos-aplicativos)
- [Abertura manual](#abertura-manual)
- [Comandos atuais na raiz](#comandos-atuais-na-raiz)
- [Builds e validação](#builds-e-validação)
- [Diagnóstico rápido](#diagnóstico-rápido)
- [Clone na VPS · documentação e código](#clone-na-vps--documentação-e-código)
- [Coordenação institucional](#coordenação-institucional)
- [Reproduzir a candidata de desenvolvimento](#reproduzir-a-candidata-de-desenvolvimento)

</details>

Para abrir os cinco aplicativos com contas de teste e API em memória, use `npm run demo`. Consulte [portas, contas, simulação de falhas e carga](laboratorio.md).

## Simular a API sem banco persistente

Use o [Sandbox do Swagger](../api/api.md#swagger-descartável) para testar gravações, permissões e consultas com perfis fictícios. Ele funciona de forma independente da instalação local.

## Instalação isolada

O [guia do Docker](../release/docker.md) descreve a validação sem iniciar serviços, os comandos para implantação autorizada e o ensaio de restauração. Não misture o banco do menu de desenvolvimento com os volumes Compose.

## Atalhos no T3

No projeto FalaAtípica, **Preview** inicia o site Next.js com recarga em [127.0.0.1:18600](http://127.0.0.1:18600/). A demonstração de sílabas funciona sem a API. Revise o tamanho do painel ou escolha um aparelho no navegador para ver o modo celular. Pare a tarefa antes de gerar o build do site no mesmo clone. Os dois modos escrevem na pasta .next.

**Push** executa o [script de publicação da branch](../../scripts/push-dev.mjs) com --publish. Envia apenas o commit atual por SSH para codex/fala-atipica-product em PedroReoli/saas-fala-atipica. Exige a branch correta e árvore limpa. Não cria commits, tags, deploy ou publicação nas lojas. Requer a credencial Git já autorizada do ambiente. Para simular localmente use `node scripts/push-dev.mjs --check`. Nenhuma das duas tarefas é automática ao criar ou encerrar um ambiente.

[Entrada](../../README.md) · [API](../api/api.md) · [Testes do menu](../../.SPRINTS/04-operations.md)

## Menu do Maia

Na raiz do clone, abra [FalaAtipica.cmd](../../FalaAtipica.cmd) ou execute `npm run ops`. Confira o resumo e responda **s** para executar. Enter cancela a confirmação. Nos submenus, 00 volta ao início e S encerra.

1. Em **01**, confira dependências, portas e espaço. Se a porta 3001 estiver ocupada, defina PORT como no roteiro abaixo antes de abrir o menu.
2. Em **02**, escolha um pacote ou Todos. A instalação usa o lockfile e substitui node_modules de cada pacote selecionado.
3. Antes de abrir a API, entre em **05**, escolha **02** para inicializar o banco local e confirme o destino. A opção **01** confere a base. A carga de demonstração em **03** é opcional e exige uma base vazia.
4. Use **04** para abrir só a API e **03** para iniciar o conjunto. As portas são 3001 (API), 5173 (Pro), 5174 (Institution), 5175 (Admin), 8081 (Kids), 8082 (Tutors) e 3000 (site). O conjunto precisa de todas livres. Ctrl+C encerra os processos iniciados. Metro roda sem recarga automática.
5. Em **06**, escolha Repositório para verificar links, comandos, catálogo e operações. A validação de aplicativos exige dependências instaladas e para no primeiro erro.
6. Em **07**, escolha api, Desenvolvimento e Pacote do servidor. Após confirmar, procure a pasta payload no caminho impresso. **08** reconfere tamanho e SHA-256. **09** mostra as últimas 20 operações registradas em artifacts/operations.jsonl. A lista contém instalações, validações, builds e operações de escrita confirmadas, sem o conteúdo das respostas da API.
7. Em **10**, crie uma cópia verificada ou escolha pela data e nome uma cópia para restaurar separadamente. **11** mantém a publicação bloqueada. **12** mostra ajuda. **13** atualiza versões. Nenhum build publica arquivos.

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

Encerre o servidor antes de seguir no mesmo terminal. `npm run install:all` instala todos os pacotes em sequência. Os nomes distinguem maiúsculas e minúsculas. Use api com server e Pro, Institution, Admin, Kids, Tutors e site com web. Os ambientes dev, staging e production identificam o pacote. Pro, Institution, Admin e Expo usam FALA_API_URL_DEV, FALA_API_URL_STAGING ou FALA_API_URL_PRODUCTION conforme o ambiente. Em dev a origem padrão termina em 127.0.0.1:3001/api. Nos demais ambientes, informe HTTPS com caminho /api. O menu inicia a API de desenvolvimento. A [configuração persistente](../release/producao.md) é separada. Uma etiqueta de build não libera seu uso em produção. O site é estático.

Em [Kids](../../Apps/Kids/eas.json) e [Tutors](../../Apps/Tutors/eas.json) há perfis EAS para development, staging e production. Os dois primeiros selecionam APK, o último AAB. No iOS, development usa simulador. Provisionar EXPO_PUBLIC_API_BASE_URL no ambiente correspondente. O menu bloqueia destinos nativos até integrar os identificadores, SDKs, assinatura e infraestrutura de build. A pasta artifacts é local. Para voltar a uma saída anterior, confira a integridade em 08 antes de selecionar o pacote por revisão. Um manifesto local não comprova autoria.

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

O procedimento exige um sistema de arquivos com suporte a links físicos. As cópias de backup create ficam em claro. Restrinja o acesso ao diretório. O resumo SHA-256 ajuda a detectar corrupção acidental. Para dados reais, continuam pendentes a proteção das cópias, a verificação de origem, a retenção e a revisão dos acessos revogados desde a cópia.

## Backup cifrado e ensaio de recuperação

Em 10, prefira a cópia criptografada. No terminal, a variável FALA_BACKUP_KEY_FILE aponta para um arquivo privado de 32 bytes binários em caminho absoluto fora do repositório. Exemplo para criar uma chave nova em ambiente isolado com Bash, sem imprimir seu conteúdo. O comando recusa sobrescrita.

```bash
export FALA_BACKUP_KEY_FILE="$HOME/fala-backup.key"
node -e "require('node:fs').writeFileSync(process.argv[1],require('node:crypto').randomBytes(32),{flag:'wx',mode:0o600})" "$FALA_BACKUP_KEY_FILE"
npm run ops -- backup seal --confirm
```

Mantenha a chave recuperável separadamente da cópia. Se ela se perder, não será possível recuperar o arquivo cifrado. Use o nome completo de saída com extensão .enc no lugar de ARQUIVO.enc. A operação verify faz uma recuperação descartável. Restore preserva a base ativa e cria outra para inspeção.

```sh
npm run ops -- backup verify ARQUIVO.enc --confirm
npm run ops -- backup restore ARQUIVO.enc --confirm
```

O [script](../../scripts/ops/vault.mjs) usa AES-256-GCM e autentica o nome original. Não renomeie a cópia. A operação usa temporários em claro. Proteja o volume e inspecione resíduos após uma interrupção abrupta. A recuperação revoga sessões administrativas e de produto, invalida convites pendentes e recusa tokens Google antigos. Confira bloqueios, vínculos, senhas e pedidos de remoção posteriores à cópia antes de reabrir o acesso.

As operações são manuais. Para continuidade real, definir frequência conforme perda tolerável, tempo máximo de recuperação, cópias externas com acesso restrito, custódia e rotação de chaves, expiração, monitoramento de falhas e ensaio periódico em outra máquina. Os dados locais dos aplicativos e as partidas ainda sem sincronização ficam fora da cópia do servidor.

## Versões dos aplicativos

A opção 13 oferece patch, minor ou major por aplicativo. A primeira linha mostra a prévia. A segunda grava a alteração local. Execute a segunda apenas se decidir mudar de versão.

```sh
npm run ops -- bump Kids patch
npm run ops -- bump Kids patch --confirm
```

Revise package.json e package-lock.json. Em Kids e Tutors, confira também a versão Expo, android.versionCode e ios.buildNumber no app.json. Compare os contadores com o último envio às lojas antes de assinar. O [comando](../../scripts/ops/bump.mjs) não cria commit ou tag. Após registrar a alteração e conferir o Git limpo, use `npm run ops -- build Kids dev web` e `npm run ops -- versions`. Para todos os pacotes, siga o roteiro abaixo. A [homologação HTTPS](../release/hosting.md) usa outros endereços e exige novas saídas.

## Abertura manual

1. Abra o CMD na pasta que contém [package.json](../../package.json). Confirme com `dir Apps`. Se estiver em outra unidade use `cd /d "CAMINHO_DO_CLONE"`, substituindo o caminho.
2. Confira `git status --short --branch`, `node --version` e `npm --version`. A [S01](../../.SPRINTS/01-baseline.md) usou Linux, Node 22.23.5 e npm 10.9.9. Se faltar uma ferramenta, interrompa antes da instalação.
3. Instale somente o pacote desejado. Para a API, rode `npm --prefix Apps/api ci --include=dev`. Substitua api por Kids, Tutors, Pro, Institution ou site ao instalar os demais. Isso substitui node_modules do pacote. A opção inclui as ferramentas mesmo quando a máquina herda NODE_ENV=production.
4. Inicialize pelo menu **05** ou pelo procedimento acima. No CMD, use `set "NODE_ENV=development"`. No Linux, use `export NODE_ENV=development`. Execute `npm run api` e aguarde a mensagem de inicialização. Se a porta estiver ocupada, escolha outra livre. No CMD, use `set "PORT=18301"` antes do comando. No Linux, execute `PORT=18301 npm run api`. Confira `http://127.0.0.1:18301/api/health` no exemplo. Espere status online. Um processo que terminou com erro não comprova que a API consultada é a sua.
5. Em outro terminal, defina NODE_ENV como development para os servidores locais. No CMD use `set "NODE_ENV=development"` e no Linux `export NODE_ENV=development`. Inicie um cliente por vez. Para encerrar cada processo use Ctrl+C no respectivo terminal. Confira o Git ao terminar. O banco local e as cópias ficam fora do Git.

### Conexão dos clientes

Os contratos de negócio mudaram para `/api/v1`. Consulte a [transição do MVP](../api/migration.md) antes de interpretar uma resposta local como integração concluída. Para iniciar clientes manualmente, copie o modelo para .env.local no diretório do cliente e reinicie o servidor de desenvolvimento. Para a porta alternativa acima, use `http://127.0.0.1:18301/api`. O valor é incorporado ao aplicativo e precisa ser público. Use o mesmo endereço para todos os clientes.

| Pacote | Variável | Modelo |
| --- | --- | --- |
| Pro e Institution | VITE_API_BASE_URL | Mesmo [modelo do Pro](../../Apps/Pro/.env.example) nos dois diretórios |
| Kids e Tutors | EXPO_PUBLIC_API_BASE_URL | [Kids](../../Apps/Kids/.env.example) e [Tutors](../../Apps/Tutors/.env.example) |

A API escuta somente em 127.0.0.1. Em dispositivo físico, loopback aponta para o próprio dispositivo. Não use túneis públicos para o MVP. Use a opção 04 para limitar a escuta do Metro ao loopback. O sinalizador --localhost isolado pode apenas alterar a URL anunciada. Para o site use `npm --prefix Apps/site run dev -- -H 127.0.0.1`.

## Comandos atuais na raiz

| Quero… | Executar | Conferir |
| --- | --- | --- |
| API com reinício em desenvolvimento | `npm run api:dev` | [Health](http://127.0.0.1:3001/api/health) retorna `status` igual a `online` na porta padrão |
| API simples | `npm run api` | [Swagger UI](http://127.0.0.1:3001/api/docs) e [JSON](http://127.0.0.1:3001/api/docs.json) |
| Pro | `npm run pro` | URL do Vite, login e carregamento de pacientes sintéticos |
| Kids ou Tutors | `npm run kids` ou `npm run tutors` | Selecionar destino no Expo. Abrir um por vez se houver conflito de porta |
| Aplicativo móvel no navegador | `npm --prefix Apps/Kids run web` ou `npm --prefix Apps/Tutors run web` | Verificar interações novamente no dispositivo |
| [Admin](../../Apps/Admin/README.md) | `npm run ops -- start Admin` | Login administrativo em 5175 |
| Institution | `npm run ops -- start Institution` | Equipe da organização selecionada em 5174 |
| Site | `npm run site` | URL informada pelo Next.js, página inicial e /aplicacoes/ |

## Builds e validação

| Pacote | Comandos declarados na raiz | Saída esperada |
| --- | --- | --- |
| Pro | `npm --prefix Apps/Pro run lint` e `npm --prefix Apps/Pro run build` | `Apps/Pro/dist/` após TypeScript e Vite. Conferir com `npm --prefix Apps/Pro run preview` |
| Site | `npm --prefix Apps/site run lint`, `npm run build:site` e `npm --prefix Apps/site run verify-build` | `Apps/site/out/` pela [configuração de exportação](../../Apps/site/next.config.ts) |
| Kids e Tutors | Scripts `android`, `ios` e `web` de cada pacote iniciam o Expo | Sem perfil de distribuição verificado |
| API | `npm --prefix Apps/api test` | Testes Node com bases sintéticas, incluindo recuperação em diretório temporário |

O site usa apenas a árvore `Apps/site`. A exportação estática é produzida por `next build`. O pacote usa uma fonte local. Sem uma origem HTTPS de publicação, o HTML inclui noindex e o sitemap não lista endereços. Consulte o [guia do site](../../Apps/site/README.md). Nenhum teste envia mensagens ou formulários.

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

O menu detecta [Institution](../../Apps/Institution/README.md) em instalação, inicialização, verificação e build. Use `npm run ops -- build Institution dev web`. No servidor de desenvolvimento, só habilite FALA_SYNTHETIC_REPORTS=1 em uma base de demonstração descartável. Sem essa opção o relatório permanece oculto. Uma restauração em arquivo separado também descarta convites institucionais sem aceite.

## Reproduzir a candidata de desenvolvimento

Use um clone limpo da revisão técnica 654f624 indicada no [contrato](../api/api.md), Node 22.23.5 e npm 10.9.9. Reserve 18309, 8081, 8082 e 5173 em loopback. A exportação do site usa outra porta livre. Instale Chromium pelo Playwright em um ambiente com as bibliotecas de sistema disponíveis. Se já existir um executável compatível, defina CHROME com o caminho absoluto e pule a instalação do navegador.

```sh
npm run ops -- install all
npm --prefix scripts/browser ci --include=dev
npm --prefix scripts/browser exec -- playwright install chromium
npm run candidate
npm run ops -- versions
```

A [verificação local](../../scripts/release/verify-candidate.mjs) exige Git limpo, usa NODE_ENV=test para os testes, fixa FALA_API_URL_DEV em http://127.0.0.1:18309/api e desativa a origem pública do site e a opção geral de relatórios sintéticos. Ela confere o repositório, executa os scripts por pacote, testa o protótipo, testa concorrência e auditoria, gera sete saídas, instala uma cópia da API em diretório temporário, abre as telas no Chromium e reconfere os sete manifestos. Os bancos dos roteiros são descartáveis. Não abra o menu em paralelo. Uma falha pode deixar pacotes individuais sem o arquivo final artifacts/candidate-*.json.

O pacote do servidor contém fontes e lockfile. Para executá-lo como processo é preciso instalar dependências de execução e preparar uma base sintética compatível em .local/fala.sqlite. O [teste da distribuição](../../scripts/release/check-server-package.mjs) abre a API em memória sem copiar a base do operador. Os builds web da candidata apontam para a porta de ensaio. Para usar outra porta, gere novos builds com a configuração correspondente. Abrir index.html diretamente não reproduz o servidor web do ensaio.

A [CI](../../.github/workflows/candidate.yml) também exige auditoria sem vulnerabilidades moderadas, altas ou críticas. Para repetir essa verificação separada em Bash, use o trecho abaixo. Uma falha do registro npm também exige investigação.

```sh
failed=0
for package in Apps/{api,Pro,Institution,Admin,Kids,Tutors,site} scripts/browser; do
  npm --prefix "$package" audit --include=dev --audit-level=moderate || failed=1
done
test "$failed" = 0
```

Confira as condições de [interrupção e recuperação](../release/release.md) e o [monitor de saúde](monitor.md). A rotina termina na geração de pacotes locais. Não existe promoção automática de ambiente.
