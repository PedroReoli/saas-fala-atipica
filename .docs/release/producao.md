# Preparação de produção · FalaAtípica

[Documentação](../README.md) / [Infraestrutura e versões](README.md)

<details>
<summary>Nesta página</summary>

- [Arquitetura da primeira instalação](#arquitetura-da-primeira-instalação)
- [Ensaio que não publica](#ensaio-que-não-publica)
- [Preparação no destino autorizado](#preparação-no-destino-autorizado)
- [Alerta operacional](#alerta-operacional)
- [Decisão restante](#decisão-restante)

</details>

[Guia local](../operations/operations.md) · [Homologação com perfis sintéticos](hosting.md) · [Admin](../../Apps/api/ADMIN.md) · [Backup](../operations/backup.md) · [Auditoria](../privacy/auditoria.md) · [Compatibilidade](../api/compatibilidade.md)

**Decisão de 20/12/2026** — Aprovar a revisão 654f624 para ensaios privados com dados fictícios. A publicação depende do aceite de privacidade, produto e infraestrutura. Nenhuma máquina externa foi provisionada. Os arquivos de serviço são modelos inativos.

A [alternativa Docker](docker.md) do dia 21 preserva a instância única e substitui os modelos systemd por serviços Compose. Confira os [fatores da equipe](../privacy/mfa.md) e a referência de [compatibilidade](../api/compatibilidade.md). Os dois modos são alternativos.

## Arquitetura da primeira instalação

Uma instância Linux por base em uma máquina dedicada, local, VPS ou VM. O proxy termina HTTPS e WSS. O Node ouve em 127.0.0.1. A API persistente usa SQLite em volume local privado, com escrita serializada. Não montar o arquivo ativo via rede nem executar várias réplicas. Consultar [limites do SQLite](https://www.sqlite.org/whentouse.html). Antes de distribuir carga, testar banco compartilhado, revogação entre instâncias, limites distribuídos e entrega de eventos com falha de um nó.

O [proxy](../../deploy/production/Caddyfile) atende seis origens de interface e uma de API. O exemplo pressupõe conexão direta do visitante ao Caddy. Ele substitui o endereço encaminhado. A API confia só no proxy em loopback e exige protocolo HTTPS e um único IP válido. O limite por minuto é de 180 requisições v1 por IP, 30 nas rotas de entrada por IP e 120 por conta de produto autenticada. Para senha há ainda o contador de tentativas da conta no banco. Processos locais podem forjar os cabeçalhos. Restringir o host e a conta do serviço. Um balanceador ou CDN adicional exige rever o modelo conforme [Express](https://expressjs.com/en/guide/behind-proxies/) e [Caddy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy).

O [servidor](../../Apps/api/server.js) desliga Swagger em produção e separa a origem administrativa das demais. O acesso administrativo exige a origem exclusiva, JWT com sessão no banco e segundo fator no login. Clientes nativos de produto podem omitir Origin, mantendo a exigência de sessão nas rotas protegidas. O Socket.IO não admite Admin e revalida contas e vínculos antes da emissão. O serviço recusa senhas temporárias de inicialização, demonstração, opção de relatório sintético ou esquema pendente. Não há liberação de indicadores institucionais sintéticos em produção.

## Ensaio que não publica

A partir da raiz com Node 22.23.5, dependências de desenvolvimento da API, Caddy e OpenSSL, informe a pasta de uma cópia instalada do pacote do servidor. Reserve 19821 e 19822 em loopback. O [roteiro](../../deploy/production/smoke.mjs) cria banco, certificado, credenciais e perfis descartáveis. O trecho do proxy é adaptado só para o teste. Não usa as contas do operador. Exige MFA, bloqueia a documentação pública, verifica separação de origens e WSS, reinicia o servidor e testa sessão e logout.

```bash
node deploy/production/smoke.mjs "$COPIA_INSTALADA_DA_API"
node --test deploy/hosting.test.mjs deploy/backup/*.test.mjs deploy/audit/*.test.mjs deploy/production/*.test.mjs
systemd-analyze verify deploy/production/*.service deploy/production/*.timer deploy/backup/*.service deploy/backup/*.timer deploy/audit/*.service deploy/audit/*.timer
```

## Preparação no destino autorizado

1. Selecionar domínios, conta de serviço sem privilégios, volume com criptografia, custódia das chaves, política de retenção e plantão. Revisar o [inventário de dados](../admin/expansao.md). Exigir aprovação documentada antes de ativar. Bloquear portas internas no perímetro. Acesso de gestão do host fica fora do painel de produto.
2. Gerar novamente os sete pacotes da mesma revisão limpa, escolhendo production em vez de staging no [roteiro de builds](hosting.md). Definir FALA_API_URL_PRODUCTION em HTTPS com /api. Só configurar FALA_SITE_ORIGIN na publicação aprovada. Para o login Google, conferir a origem e os identificadores do [painel](../../Apps/Admin/README.md). Validar manifestos com `npm run ops -- versions`. Os pacotes de homologação apontam para loopback. Não reutilizá-los publicamente.
3. Copiar o conteúdo de cada payload para uma pasta de revisão imutável. A raiz da revisão recebe api e public com uma pasta por interface, respeitando a caixa de Admin, Pro, Institution, Kids, Tutors e site. Instalar dependências do servidor com `npm ci --omit=dev --ignore-scripts` na cópia de api. O modelo usa /opt/fala/current para a revisão ativa e /opt/fala para as ferramentas versionadas. Manter a revisão anterior e cópia externa verificada. O usuário fala precisa ler o código e gravar somente nos diretórios de estado autorizados. Caddy precisa ler apenas as seis raízes públicas.
4. Conferir [configuração de exemplo](../../deploy/production/api.conf.example), [unidade de serviço](../../deploy/production/fala-api.service) e Caddy. Substituir todos os endereços .invalid e validar fora do ar. Preparar /var/lib/fala, privado do usuário fala, modo 0700. FALA_DB_PATH aponta a um arquivo .sqlite em caminho absoluto sem links. A chave JWT e a [chave da equipe](../privacy/mfa.md) exigem 32 bytes aleatórios independentes, cada uma em base64url sem preenchimento. TOTP exige 20 bytes aleatórios em Base32. Proteger os segredos fora da árvore com acesso mínimo. Nunca usar os mesmos valores para JWT, TOTP, auditoria ou backup.
5. Na pasta da API, como usuário de serviço, com NODE_ENV=production e FALA_DB_PATH, executar `node src/core/runtime.js init --confirm` somente para uma base nova. O comando recusa sobrescrita. Em base existente, parar escritas, verificar backup e executar `node src/core/runtime.js migrate --confirm` após aprovação. O processo do servidor verifica número, nome e checksum das migrações e recusa atualizações automáticas.
6. Criar uma única conta de operação conforme [MFA e recuperação](../../Apps/api/ADMIN.md), usando `node admin-init.js` na distribuição com senha temporária de provisionamento e chave do autenticador. Remover variáveis de cadastro do ambiente do serviço. Uma conta anterior sem MFA exige rotação antes da partida. Validar login, saída, revogação e autorização por perfil. As licenças são informativas por padrão. Habilitar FALA_REQUIRE_LICENSE=1 só depois de aprovar a regra comercial. Cobrança, emissão e conciliação não fazem parte dessa opção.
7. Validar [cópia externa](../operations/backup.md), [exportação da trilha](../privacy/auditoria.md) e alerta independente antes da abertura. Os modelos usam o mesmo usuário fala para ler o banco privado. Separar a custódia das cópias no provedor. Aprovar limites de perda e tempo de recuperação. A política de retenção automática do backup permanece desligada por padrão.
8. Em caso de falha, interromper tráfego e escritas. Retornar à revisão anterior apenas se o esquema e os clientes forem compatíveis. Não remover migrações. Recuperar uma cópia separada, reconciliar revogações, credenciais, consentimentos e divergências da trilha antes de decidir a troca. Preservar filas locais. O [Tutors antigo](../api/compatibilidade.md) não consegue ler rodadas de jogos novos.

## Alerta operacional

O [timer](../../deploy/production/fala-health.timer) usa o [monitor](../operations/monitor.md) no loopback com os cabeçalhos de teste do proxy. Isso mede a resposta da API. Um observador externo deve verificar também TLS, DNS e indisponibilidade do próprio host. As falhas de unidades podem acionar [alerta](../../deploy/production/fala-alert@.service). Preencher /etc/fala/alert.conf sob controle do operador com FALA_ALERT_URL HTTPS sem credenciais, parâmetros ou fragmento e FALA_ALERT_TOKEN exclusivo. O [emissor](../../deploy/production/alert.mjs) só envia identificador do incidente, hora, unidade e tipo da falha. Não segue redirecionamentos nem inclui logs ou dados de contas. A resposta 2xx indica aceite pelo endpoint. A confirmação pelo plantão, a política de repetição e a escalada humana continuam sob responsabilidade da operação. O teste usou um receptor simulado, sem contato externo.

## Decisão restante

Validar com responsáveis o fluxo de consentimento e representação, retenção e descarte por finalidade, atendimento de direitos e resposta a incidentes. Aprovar conteúdo infantil, acessibilidade assistiva e modelos profissionais com seus públicos. Novas rodadas do Kids recebem proteção nativa ou [proteção web](../product/avatar.md#rodadas-offline-na-web). Registros antigos permanecem legíveis até o recibo. A auditoria cobre a API e as exportações verificadas. Ações externas ao serviço e leituras offline exigem controles adicionais. Não tratar os testes como certificação de LGPD ou garantia contra ataques.
