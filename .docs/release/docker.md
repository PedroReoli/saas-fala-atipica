# FalaAtípica em Docker

[Documentação](../README.md) / [Infraestrutura e versões](README.md)

Consulte o [planejador de retorno](rollback.md) e o [inventário de software](sbom.md). O volume signals recebe do agendador a data de verificação. A API monta esse volume somente para leitura e consulta /signals/state/verified. O [painel](../admin/central.md) não precisa das chaves nem dos arquivos de backup.

O [atalho da raiz](../../fala) prepara o [Compose](../../compose.yaml) para um único host Linux com Docker Engine, BuildKit, Compose v2.20.2 ou mais recente e acesso às portas 80 e 443. Use uma versão do Engine compatível com healthcheck start_interval (25 ou superior). A primeira compilação baixa imagens e dependências dos lockfiles. Nenhuma conta de pagamento, monitoramento ou armazenamento remoto é necessária.

**Situação em 21/12/2026** — Configuração conferida e rotinas testadas com bases descartáveis. O daemon recusou acesso neste ambiente. A montagem dos volumes, a construção das imagens e o funcionamento do conjunto em contêiner ainda precisam de ensaio. Este guia não autoriza publicação.

## Escolha uma instalação

Execute na raiz do projeto, em terminal privado, sem gravar a sessão. Use uma única opção de instalação por projeto Compose.

| Finalidade | Comando |
| --- | --- |
| Conferir configuração e acesso ao Engine sem alterar o host | `./fala doctor` ou `./fala doctor exemplo.com.br` |
| Validar configuração sem criar volumes ou serviços | `./fala check` |
| Instalação privada na própria máquina | `./fala install` |
| Verificar configuração para um domínio de exemplo | `./fala check exemplo.com.br` |
| Instalação pública futura, somente após autorização e revisão | `./fala install exemplo.com.br` |

O instalador executa o diagnóstico antes de compilar. Ele não verifica portas livres, DNS, TLS ou espaço em disco.

Sem domínio, o proxy publica somente em 127.0.0.1. Os endereços são https://www.localhost, https://admin.localhost, https://pro.localhost, https://instituicao.localhost, https://familia.localhost, https://kids.localhost e https://api.localhost/api/health. O resolvedor precisa apontar esses nomes para loopback. O Caddy usa uma autoridade local. Para obter somente o certificado público, use `./fala local-ca > fala-local.crt`. Confira a origem antes de confiar nele em um perfil de testes. Não desative a verificação TLS.

**Com domínio explícito, as portas ficam públicas em IPv4.** Substitua o exemplo pelo domínio aprovado, sem www. Configure antes os sete nomes acima no DNS e permita HTTP e HTTPS até o Caddy. Ele solicita certificados públicos automaticamente. O Docker fornece as versões web de Kids e Tutors. Aplicativos de loja exigem builds próprios. Para separar teste e produção, use hosts separados ou ambientes Docker isolados com projetos e volumes diferentes. Preserve o arquivo local .fala-domain criado após o cadastro. O atalho usa o mesmo domínio no build, no proxy e nas origens exatas da API.

## Primeiro acesso

1. O instalador pede e-mail, senha de 12 a 256 caracteres e confirmação. O terminal oculta as respostas. Cadastre a chave exibida no autenticador TOTP e confirme com o código atual. O instalador recusa uma base ou chaves existentes. Não existe senha padrão.
2. A instalação cria uma cópia cifrada e aguarda os indicadores de saúde. Abra Admin com o próximo código. Cadastre profissionais e gestores e configure o [segundo fator](../privacy/mfa.md). O domínio do Admin é exclusivo. A instalação usa acesso local por senha e autenticador.
3. O PRO solicita licença. Verifique habilitação e condições antes de ativar. Uma licença institucional ativa é necessária para ampliar grupos ou emitir convites nessa instalação. A família entra por convite. A jornada do Kids exige vínculo ativo e profissional habilitado.
4. Se houver falha depois da criação da conta, preserve os volumes. Confira `./fala status` e os logs de api, gateway e snapshots. Corrija a causa e use `./fala backup` e `./fala up`. Se faltar .fala-domain, recupere o nome original da instalação em uma única linha nesse arquivo antes de subir. Nunca inicialize outra base por cima.

## Operação e recuperação

| Comando | Efeito |
| --- | --- |
| `./fala status` | Estado dos serviços e versão do banco |
| `./fala stop` e `./fala up` | Parada e retorno com os volumes preservados, sem migração implícita |
| `./fala backup` | Cria uma cópia manual e testa a recuperação |
| `./fala verify` | Verifica a cópia mais nova em área temporária |
| `./fala restore-copy` | Materializa a última cópia em /copies/verified/recovery, sem substituir a base ativa ou uma recuperação anterior |
| `./fala upgrade-confirmed` | Preserva imagens, compila, para cópias e API, ensaia recuperação e migração, migra a base, verifica a cópia anterior e sobe a versão. Exige autorização para atualizar a base |
| `./fala verify-upgrade` | Repete o ensaio temporário da cópia usada na última preparação de migração bem-sucedida |
| `./fala restore-upgrade` | Verifica esse ponto e materializa a base anterior em /copies/verified/recovery. Não troca o banco em uso |

Antes de atualizar, preserve a versão anterior das imagens e a configuração. A variável FALA_RELEASE identifica as imagens. Use uma etiqueta diferente por versão e mantenha a selecionada no ambiente para os comandos seguintes. Um rollback após mudança de esquema requer recuperação separada, validação de versões e reconciliação de dados posteriores à cópia. A promoção de uma restauração é deliberadamente manual. Os acessos, convites pendentes, transferências e fatores da equipe são invalidados. PINs existentes ficam bloqueados até nova configuração no Tutors.

A API fica em loopback no espaço de rede do proxy, sem porta própria publicada. O proxy não monta banco nem chaves do aplicativo. A API executa como usuário node e monta chaves de serviço somente para leitura. O processo de cópias fica sem rede, com banco e chave de backup em leitura. Sem réplicas concorrentes do escritor SQLite.

O agendador verifica a cada hora se a última cópia automática tem 24 horas ou mais. Conserva sete automáticas após validar a nova cópia e sinaliza atraso acima de 26 horas. Cópias manuais e restaurações permanecem até descarte autorizado. Cópias usam AES-256-GCM. A restauração materializada contém dados em claro e exige custódia privada. Os volumes state, keys, vault e copies têm funções distintas. Guarde cópias protegidas das chaves separadamente. Não use down -v. Perder o disco pode destruir todos os volumes. Consulte a [rotina de segundo volume](../operations/backup.md) para recuperação fora do host. A instalação local não ativa essa rotina nem envia alertas a terceiros.

## Ensaio periódico de restauração

O [agendador](../../deploy/docker/snapshots.cjs) ensaia a cópia diária mais recente a cada seis horas e sempre que uma cópia nova aparece. A [rotina](../../deploy/docker/rehearsal.cjs) abre uma restauração temporária no volume de cópias, testa as migrações, confere a integridade, as referências e a ausência de sessões ativas na cópia, depois remove a pasta temporária. O agendador não recebe chaves de autenticação da API.

A prova local em /signals/state/rehearsal.json liga o arquivo ao horário da verificação e às versões do banco antes e depois do ensaio. Se a prova tiver sete horas ou mais, a cópia superar 26 horas ou os arquivos divergirem, a verificação de saúde falha. Em falha de execução, o agendador retira o sinal de backup do Admin, registra backup.rehearsal com resultado failed e tenta de novo no ciclo horário seguinte. Confira disco, integridade, permissões e custódia das chaves. Não descarte as cópias antigas enquanto o problema persistir. Verifique pastas temporárias privadas após uma interrupção abrupta.

## Atualização com ponto de recuperação

1. Em janela autorizada, confira a saúde da versão instalada, preserve os manifestos e garanta espaço para imagens, cópia cifrada e bancos temporários. Use a mesma pasta do projeto. Defina FALA_RELEASE para a nova versão. Os contêineres api e gateway anteriores precisam estar em execução.
2. Execute `./fala upgrade-confirmed`. Uma trava local impede outra atualização simultânea na pasta. Antes de compilar, o comando marca as imagens em uso com uma etiqueta recovery identificada por data UTC e processo. Guarde as etiquetas e os IDs exibidos. São referências de contingência, separadas das versões estáveis do planejador. Se uma interrupção deixar .fala-upgrade.lock, confira se há outra atualização em execução antes de remover a trava vazia.
3. Após parar os escritores, a rotina registra o caminho da cópia cifrada e ensaia sua recuperação, incluindo migração e conferência do autenticador administrativo. Uma preparação bem-sucedida atualiza /copies/verified/upgrade.json. Se a preparação falhar, o marcador pode continuar apontando para uma atualização anterior. Confira o nome do arquivo antes de usá-lo. Depois da migração, a rotina repete o ensaio sobre o mesmo arquivo, sem selecionar um backup mais novo.
4. Se uma etapa falhar, interrompa a liberação e confira `./fala status`. A versão nova pode estar parcialmente em execução se a falha ocorrer ao iniciar os serviços. Para revalidar o ponto de recuperação, mantenha a imagem de manutenção usada na migração e rode `./fala verify-upgrade`. Havendo autorização para gerar dados em claro, use `./fala restore-upgrade`. A restauração preserva o esquema de origem e invalida acessos. A reconciliação de gravações posteriores e a promoção de uma cópia exigem decisão humana.
5. Ao final da atualização, o comando exige saúde do Compose, testa a API interna e consulta o banco. Antes de reabrir o acesso, confira as interfaces, HTTPS e WSS no destino.

Em 26/12/2026, `NODE_ENV=test node --test deploy/docker/*.test.mjs` passou em 13 testes locais. Incluiu atualização simulada com Docker substituído, recusa de reinício após falha de verificação, ensaio real de cópia sintética SQLite da revisão 036, corrupção e recuperação após backup posterior. Os contêineres não foram iniciados no destino.

## Identificação do ambiente no cliente

O build do gateway usa a identificação de testes em localhost. Em um domínio privado de homologação, defina FALA_WEB_ENV=staging no ambiente de compilação. O valor padrão auto identifica um domínio externo como produção. Se trocar o destino, gere um novo artefato identificado para ele. O aviso não isola o banco de dados. Separe as instalações, os volumes e as credenciais.
