# S12 · Homologação e lançamento

[Quadro](README.md) · [Etapa anterior](11-site.md) · [Fechamento](README.md) · [Guia relacionado](../.docs/operations.md)

**Objetivo** — Demonstrar que a versão candidata pode ser operada, monitorada e recuperada.

**Depende de** — S01–S11, responsáveis pela operação e ambiente de homologação isolado.

**Skills sugeridas** — `ci-cd`, `deploy`, `testar`, `security`, `changelog-release-notes`. Conferir o [roteador](../.agents/SKILLS-ROUTER.json) e abrir apenas as pertinentes à tarefa.

## Por onde começar

Congelar uma revisão candidata. Listar pacotes, versões, configurações, responsáveis pela decisão e critérios de interrupção. A preparação de uma release não concede autorização para publicação ou migração.

## Ordem de execução

- [ ] **S12.1** · Criar pipeline para instalação reproduzível, lint, tipos, testes, contrato OpenAPI e builds por pacote. Verificar dependências, origem, integridade e ausência de segredos nos artefatos.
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

Usar o [modelo de evidência](README.md#registro-de-evidência). Sem evidência de execução desta etapa.
