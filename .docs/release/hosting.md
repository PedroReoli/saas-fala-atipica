# Homologação sintética em uma máquina

[Documentação](../README.md) / [Infraestrutura e versões](README.md)

<details>
<summary>Nesta página</summary>

- [Topologia e limites](#topologia-e-limites)
- [Preparar em ambiente autorizado](#preparar-em-ambiente-autorizado)
- [Iniciar e acessar](#iniciar-e-acessar)
- [Aceite e interrupção](#aceite-e-interrupção)
- [Antes de pensar em escala](#antes-de-pensar-em-escala)

</details>

[Operações](../operations/operations.md) · [Administração](../../Apps/api/ADMIN.md) · [Monitoramento](../operations/monitor.md) · [Decisão de lançamento](release.md)

Esta receita requer autorização para a máquina de destino. Serve para uma estação local ou uma máquina virtual isolada em VPS ou nuvem. Todos os processos e túneis escutam somente em 127.0.0.1. Não abrir portas públicas, alterar DNS, ativar um serviço de sistema ou conectar bases existentes. Reservar a máquina para a equipe autorizada durante o ensaio. Outros usuários e processos locais também alcançam o loopback.

## Topologia e limites

| Processo | Porta e protocolo em 127.0.0.1 | Função |
| --- | --- | --- |
| API do ensaio | 18401 HTTP | Node único, SQLite em memória e Socket.IO. Sem encaminhamento pelo túnel |
| Caddy | 18443 HTTPS e WSS | Health, rotas v1 e Socket.IO. Swagger bloqueado |
| Pro, Institution, Admin | 5173, 5174, 5175 HTTPS | Três origens e diretórios distintos |
| Kids e Tutors | 8081, 8082 HTTPS | Exportações web, sem Metro |
| Site | 18444 HTTPS | Páginas estáticas sem acesso autorizado à API |

O [Caddyfile](../../deploy/Caddyfile) usa certificado fornecido pelo operador, desliga a API de administração do Caddy, o HTTPS automático e os redirecionamentos. Cada raiz web contém somente a saída do respectivo build. O proxy preserva os caminhos e o upgrade de WebSocket. Em 18443 o health aceita consultas sem Origin. As chamadas do Admin exigem a origem de 5175 e ficam em `/api/v1/admin/*`. O restante de v1 e `/socket.io/*` exige uma das outras quatro origens dos aplicativos. Essa restrição no proxy complementa a autenticação. O servidor HTTP interno conserva as origens locais do desenvolvimento. Não compartilhar a porta 18401.

## Preparar em ambiente autorizado

Usar uma revisão limpa e aprovada, dependências instaladas pelos locks conforme o [guia](../operations/operations.md), Node compatível com o projeto, Bash, Caddy 2 atualizado e OpenSSL. Conferir disponibilidade de todas as portas antes de iniciar. O ensaio não usa 3001. Os comandos abaixo exemplificam uma pasta nova sob o diretório pessoal. Executar na raiz de um clone limpo sem arquivos de ambiente, com uma só saída de homologação por aplicativo e revisão.

```bash
set -eu
umask 077
unset FALA_SITE_ORIGIN VITE_GOOGLE_CLIENT_ID FALA_GOOGLE_CLIENT_ID FALA_SYNTHETIC_REPORTS
export FALA_API_URL_STAGING=https://127.0.0.1:18443/api
rev=$(git rev-parse HEAD)
dest="$HOME/fala-ensaio-$rev"
node --test deploy/hosting.test.mjs
npm run ops -- build api staging server
for app in Pro Institution Admin Kids Tutors site; do
  npm run ops -- build "$app" staging web
done
node deploy/prepare.mjs "$dest" artifacts/*-staging-*-"${rev:0:12}"-*
```

O [preparador](../../deploy/prepare.mjs) recusa versões de Git divergentes, duplicatas, diretório de destino existente e alteração de conteúdo em relação ao manifesto. Procura a URL de homologação no JavaScript dos cinco clientes. Esse teste de presença é parcial. Compare os hashes de `packages.json` com os artefatos de origem aprovados por canal confiável. O manifesto local não comprova autoria. Se houver vários builds da revisão, informe os sete caminhos individualmente. Em caso de cópia incompleta, isole o diretório e prepare outro. O site permanece sem indexação.

Para uma VM, preparar no próprio clone isolado ou transferir a pasta por canal autenticado e conferir novamente a integridade antes de executar. Usar conta sem privilégios e uma máquina sem dados reais. Instalar apenas as dependências de execução na cópia da API, com rede restrita ao registro aprovado ou cache local preparado. Não modificar o artefato original.

```bash
cd "$dest"
npm --prefix api ci --omit=dev --ignore-scripts --no-audit --no-fund
openssl req -x509 -newkey rsa:3072 -nodes -days 1 -subj '/CN=127.0.0.1' \
  -addext 'subjectAltName=IP:127.0.0.1' -keyout tls/local.key -out tls/local.crt
chmod 600 tls/local.key
openssl x509 -in tls/local.crt -noout -fingerprint -sha256
caddy validate --adapter caddyfile --config Caddyfile
```

Interrompa se a validação falhar. Nunca aceite um certificado inesperado. Distribua apenas o certificado público por canal autenticado, confira sua impressão digital e limite a confiança ao perfil descartável do navegador usado no ensaio. Não desative a verificação TLS. A chave privada fica protegida no destino. Não copie a chave para o navegador, repositório ou imagem de build.

## Iniciar e acessar

Em um terminal na pasta preparada, injete duas senhas aleatórias temporárias distintas, de 16 a 256 caracteres, pelo gerenciador de segredos da sessão. Para execução manual em Bash, use leitura sem eco e sem histórico de valores.

```bash
read -rs -p 'Senha sintética dos perfis de produto: ' FALA_DEMO_PASSWORD
echo
read -rs -p 'Senha administrativa separada: ' FALA_ADMIN_PASSWORD
echo
export FALA_DEMO_PASSWORD FALA_ADMIN_PASSWORD NODE_ENV=test
exec node serve.mjs
```

O [lançador](../../deploy/serve.mjs) exige `NODE_ENV=test`, monta o serviço da API com as migrações da cópia e carrega apenas perfis sintéticos. Não chama o inicializador de disco nem lê arquivos de ambiente. Define `FALA_CORS_ORIGINS` com as cinco origens HTTPS, remove as senhas do ambiente do processo após a leitura e usa uma chave JWT efêmera. O Google fica desativado. Use `kid-1@example.invalid`, `tutor-1@example.invalid`, `pro-1@example.invalid`, `manager-1@example.invalid` e o administrador separado `admin@example.invalid`. A segunda família usa o sufixo `-2`. Não reutilize credenciais fora da sessão. Em outro terminal, na mesma pasta, inicie o proxy em primeiro plano.

```bash
caddy run --adapter caddyfile --config Caddyfile
```

Se o destino for remoto, use o alias SSH da máquina já autorizado e a chave de host previamente verificada. Na estação, encaminhe somente as portas TLS necessárias. O exemplo completo inclui o painel administrativo para o responsável pela validação. Omitir 5175 para sessões sem esse escopo.

```bash
ssh -N -o ExitOnForwardFailure=yes -o StrictHostKeyChecking=yes \
  -L 127.0.0.1:18443:127.0.0.1:18443 -L 127.0.0.1:18444:127.0.0.1:18444 \
  -L 127.0.0.1:5173:127.0.0.1:5173 -L 127.0.0.1:5174:127.0.0.1:5174 \
  -L 127.0.0.1:5175:127.0.0.1:5175 -L 127.0.0.1:8081:127.0.0.1:8081 \
  -L 127.0.0.1:8082:127.0.0.1:8082 "$FALA_SSH_ALIAS"
```

## Aceite e interrupção

Defina `FALA_CERT` como caminho absoluto para o certificado público da sessão e, quando necessário, `FALA_SSH_ALIAS` como alias da VM autorizada. Na estação de teste, com os sete encaminhamentos ou diretamente na máquina local, use o certificado público conferido. No clone da mesma revisão com as dependências de desenvolvimento da API, execute o [teste HTTPS e WSS](../../deploy/smoke.mjs).

```bash
curl --noproxy '*' --fail --cacert "$FALA_CERT" https://127.0.0.1:18443/api/health
read -rs -p 'Senha sintética dos perfis de produto: ' FALA_DEMO_PASSWORD
echo
export FALA_DEMO_PASSWORD
node deploy/smoke.mjs "$FALA_CERT"
unset FALA_DEMO_PASSWORD
```

O teste exige seis páginas HTML, health online, recusa de Swagger, origem estranha e acesso administrativo fora de seu painel. Valida login do responsável e conexão autenticada por WSS. Depois, abra o Kids e o Tutors em perfis separados, conclua uma rodada, confira a atualização sem recarga e acompanhe uma sessão no Pro. Confira o escopo institucional e o login administrativo separado. Verifique o console e a lista de ouvintes locais. Interrompa se houver endereço externo, erro de certificado, falha de autenticação, exposição entre perfis ou ausência de sincronização. Health sozinho não comprova essas jornadas.

Feche o túnel, encerre Caddy e Node com Ctrl+C, remova a confiança temporária e descarte o perfil do navegador, inclusive filas locais. Encerrar o processo perde todas as escritas da sessão. Para reverter, inicie uma pasta anterior verificada com novos segredos e certificado válido e repita o aceite. A equipe autorizada deve descartar as credenciais, chave e cópia temporária conforme a política do ambiente. Restrinja logs aos metadados necessários, sem corpos de requisição, códigos, senhas ou tokens. Revise retenção com o operador.

## Antes de pensar em escala

Esta proposta usa uma instância por ensaio e uma sessão de equipe por máquina. O Express vê o endereço local do proxy e aplica limites compartilhados. O Caddy retira cabeçalhos de IP encaminhado. Não ativar confiança irrestrita em proxies. Várias réplicas separariam bancos, eventos, limites e sessões. Persistência, restauração, limites por identidade, consentimento, autenticação externa, operação de múltiplas instâncias e testes em aparelhos físicos exigem decisões e ensaios próprios. A receita não autoriza uso clínico ou produção.

Referências técnicas consultadas em 20/12/2026. O [bind do Caddy](https://caddyserver.com/docs/caddyfile/directives/bind), as [opções globais](https://caddyserver.com/docs/caddyfile/options), o [TLS](https://caddyserver.com/docs/caddyfile/directives/tls) e o [proxy reverso](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy) orientam os ouvintes e o transporte. Consulte também [Socket.IO atrás de proxy](https://socket.io/docs/v4/reverse-proxy/), [Express e endereços encaminhados](https://expressjs.com/en/guide/behind-proxies/) e [limites de concorrência do SQLite](https://www.sqlite.org/whentouse.html).
