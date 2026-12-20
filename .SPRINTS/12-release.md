# S12 · Homologação e lançamento

[Quadro](README.md) · [Etapa anterior](11-site.md) · [Fechamento](README.md) · [Guia relacionado](../.docs/operations.md)

**Objetivo** — Demonstrar que a versão candidata pode ser operada, monitorada e recuperada.

**Depende de** — S01–S11, responsáveis pela operação e ambiente de homologação isolado.

**Skills sugeridas** — `ci-cd`, `deploy`, `testar`, `security`, `changelog-release-notes`. Conferir o [roteador](../.agents/SKILLS-ROUTER.json) e abrir apenas as pertinentes à tarefa.

## Por onde começar

Congelar uma revisão candidata. Listar pacotes, versões, configurações, responsáveis pela decisão e critérios de interrupção. A preparação de uma release não concede autorização para publicação ou migração.

## Ordem de execução

- [x] **S12.1** · Criar pipeline para instalação reproduzível, lint, tipos, testes, contrato OpenAPI e builds por pacote. Verificar dependências, origem, integridade e ausência de segredos nos artefatos.
- [ ] **S12.2** · Executar jornadas com contas fictícias, instituições separadas, rede instável, sessão expirada, concorrência e restauração de dados. Repetir em aparelhos e navegadores suportados.
- [ ] **S12.3** · Gerar artefatos imutáveis com revisão, versão e ambiente. Testar atualização das versões móveis em uso e compatibilidade da API com clientes anteriores.
- [ ] **S12.4** · Estabelecer métricas de disponibilidade, erros, latência, sincronização e falhas de gravação. Ensaio de alerta com destinatário definido e procedimento de incidentes.
- [ ] **S12.5** · Ensaiar restauração em destino separado, reversão do serviço e recuperação de migração. Medir indisponibilidade e perda máxima de dados toleradas com a operação.
- [ ] **S12.6** · Reunir evidências técnicas, de acessibilidade, privacidade, revisão humana e notas de versão. Registrar decisão de liberar ou adiar por pacote.
- [ ] **S12.7** · Somente com autorização específica, implantar por etapas e verificar health, autenticação e jornada essencial. Registrar resultado, versão ativa e revisão posterior.

## Aceite verificável

| Cenário | Resultado a demonstrar |
| --- | --- |
| Clone e build | Mesmo código e configuração reproduzem o pacote identificado. Sem assinatura ou dependência obrigatória, a distribuição fica bloqueada |
| Incidente simulado | Alerta chega ao responsável. A versão segura volta a operar e os dados restaurados conferem com a amostra de controle |
| Decisão final | Cada item tem evidência e responsável. Sem aceite de isolamento, notas persistidas, privacidade ou recuperação, a etapa continua aberta |

## Se houver falha

Parar a expansão, bloquear a operação comprometida e comunicar o responsável. Restaurar a versão compatível ensaiada. Só intervir em dados sob plano de recuperação autorizado. Reexecutar as verificações e registrar o incidente.

**Revisão sugerida** — Responsável pela release, operação, produto, privacidade e revisor independente.

## Registro da execução

### 20/12/2026 · 84f660c · expansão em validação

A equipe dividiu API, experiências profissionais e jogos entre subagentes e integrou Administração, operação e privacidade. A [síntese da pesquisa](../.docs/expansao.md) reúne fontes e limites de uso. O [painel](../Apps/Admin/README.md) é separado e a exigência de licença está desativada por padrão.

- [Execução](evidencias/expansao/execucao.txt) em clone limpo com dados sintéticos. A primeira passagem c54c0d3 passou com 184 testes. A revisão final adicionou o teste de licença. Os 185 testes da candidata, os quatro de hospedagem e as jornadas em Chromium passaram. Onze migrações, 54 operações e 42 caminhos. A conexão por Socket.IO atualizou o histórico da família. Verificados isolamento entre contas, expiração, ferramentas do Admin e conferência de reenvios sob concorrência.
- [Desenvolvimento](evidencias/expansao/candidate.json) e [homologação](evidencias/expansao/staging.json) têm sete pacotes cada. A primeira configuração do Caddy aceitava um parâmetro de raiz sem expandi-lo na versão 2.6.2. Corrigida com raízes explícitas. O ensaio final verificou seis interfaces, origens recusadas, login HTTPS e WSS. O [checksum](evidencias/expansao/pacote.sha256) identifica o pacote local extraído e comparado com os sete builds. A receita usa memória e uma única instância.
- [Auditoria npm](evidencias/expansao/auditoria.json) com corte alto passou nos oito diretórios. Os dois aplicativos Expo 57 registram sete entradas moderadas cada nas cadeias de minimatch e css-what. Evitou-se forçar versões incompatíveis. A revisão de dependências continua necessária.
- CLI em diretório descartável com perfis sintéticos. Verificadas criação cifrada, recuperação de teste e restauração separada. A versão do Kids subiu apenas na cópia. O login Google foi ensaiado com certificados sintéticos e o provedor real continua pendente. O limite de licença foi testado ligado e desligado.
- A publicação permanece bloqueada. Não houve uso de dados reais, implantação pública ou execução do fluxo remoto de CI nesta verificação. Consultar [pendências](../TODO.md) e [guia de recuperação](../.docs/operations.md).

### 20/12/2026 · e143462 · EM VALIDAÇÃO

Codex executou a homologação local em Linux com dados sintéticos. Os subagentes revisaram API, clientes e empacotamento. Skills aplicadas na etapa — subagentes, testar, ci-cd, security, changelog-release-notes e documentacao-checklists. Revisão humana permanece pendente. [Relatório consolidado](../.docs/release.md) · [commits](evidencias/release/commits.txt) · [testes](evidencias/release/testes.json) · [auditoria](evidencias/release/auditoria.json).

- **S12.1** · [CI](../.github/workflows/candidate.yml) com ações fixadas por revisão, instalação pelo lock, contratos, verificações por pacote e auditoria independente. `npm run candidate` em clone limpo, Node 22.23.5 e npm 10.9.9. Primeira execução em fca1749 interrompida com saída 143 durante Pro. Repetição em e143462 com 148 testes aprovados e zero ignorados. Uma cópia da API empacotada instalou as dependências de execução e respondeu a health e OpenAPI com seis migrações e 29 caminhos. Antes, a remoção simulada de um módulo obrigatório passava pelo teste de sintaxe. O novo ensaio carrega os módulos da saída. O teste de manifesto recusa mudança de revisão, ambiente e ausência do pacote.
- **S12.2** · Chromium em loopback e SQLite descartável. A revisão corrigiu rascunhos, fila após envio parcial, liberação de agenda, saída do último profissional, auditoria e precisão da revogação. O [ensaio adicional de mensagem](evidencias/release/rascunho.cjs) passou com o build repetido do Tutors. A resposta do POST se perdeu depois da gravação, a próxima leitura falhou e a repetição manteve o rascunho e o mesmo identificador, com uma linha no banco. Executar `node .SPRINTS/evidencias/release/rascunho.cjs <pasta-payload>` com a configuração do [guia](../.docs/operations.md). Não há simuladores neste host. Faltam Android SDK e macOS com Xcode, assinaturas, navegadores adicionais e uso assistido.
- **S12.3** · [Execução final](evidencias/release/execucao.txt) com saída 0 e [seis pacotes dev](evidencias/release/candidate.json). Cinco pacotes produziram o mesmo SHA-256 em dois diretórios. No site, a comparação dos arquivos JavaScript mostrou identificadores de módulo diferentes e os nomes dos arquivos mudaram. Uma terceira exportação no mesmo diretório repetiu o hash local. Fixar o caminho de compilação e conferir o manifesto antes de promover uma saída. A integridade aqui é verificável por hash, sem armazenamento imutável ou assinatura. Falta validar a atualização dos aplicativos e a transição dos clientes antigos.
- **S12.4** · `node --test scripts/ops/monitor.test.mjs` cobre o [monitor de terminal](../.docs/monitor.md), falha 503, alerta, recuperação 200 e contagens de erros. Falta confirmar entrega externa ao plantão e definir limites de operação.
- **S12.5** · [Recuperação](../Apps/api/test/recovery.test.js) com falha de migração, parada e restauração separada. Health em 181 ms, leitura autenticada em 1.283 ms e uma rodada posterior à cópia ausente no destino. O [ensaio entre revisões](evidencias/release/rollback.cjs) passou separadamente com `NODE_ENV=test node --test .SPRINTS/evidencias/release/rollback.cjs` no Linux, Git com histórico e tar. A API antiga recusou o esquema 006. A volta à fca1749 em cópia 005 invalidou a sessão antiga e manteve intacta a origem 006. Health em 71 ms e controle autenticado em 453 ms a partir da parada, com os pacotes previamente instalados. Faltam metas aprovadas e ensaio no ambiente alvo.
- **S12.6** · Adiar os seis pacotes. Auditoria com corte alto saiu 1 em Kids e Tutors e 0 nos outros cinco diretórios. Sem execução remota do workflow, revisão externa ou aceite dos públicos. Próxima ação e responsáveis por área no [checklist](../.docs/release.md#checklist-de-lançamento-em-ordem).
- **S12.7** · Publicação BLOQUEADA. Nenhuma implantação ou migração real autorizada. Em falha, parar o ensaio, preservar a base e a fila e testar uma cópia compatível em separado. Não reutilizar automaticamente um backup em serviço.
