# Próxima entrega · homologação

**S12 EM VALIDAÇÃO · lançamento BLOQUEADO.** A [candidata e143462](.docs/release.md) é para desenvolvimento local com dados sintéticos. Ver [quadro](.SPRINTS/README.md), [checkpoint](.SPRINTS/context.md) e [evidências](.SPRINTS/12-release.md).

## Prioridade técnica

- [ ] Mobile · avaliar a cadeia Expo/Metro com correções para image-size e tar nos dois aplicativos. Repetir a [auditoria](.SPRINTS/evidencias/release/auditoria.json), os jogos com imagens, a fila offline e a atualização nativa assinada.
- [ ] Engenharia · padronizar o diretório do build web na CI e repetir a comparação de hashes. Testar clientes antigos antes de planejar a adoção da API v1.
- [ ] Operação · ensaiar Windows com Maia, plantão externo, banco e recuperação com metas aprovadas. Nenhum acesso à infraestrutura real faz parte deste checkpoint.
- [ ] Produto e privacidade · validar com os quatro públicos, revisar voz, imagens, caixa de atendimento, consentimento, controle do adulto, dados locais e limites dos indicadores institucionais.

## Entregas verificadas nesta rodada

- [x] S01–S04 · diagnóstico, documentação, operações e builds locais em Linux.
- [x] S05–S06 · servidor v1, isolamento, persistência transacional e componentes de interface.
- [x] S07–S11 · quatro experiências autenticadas e site estático em ambiente sintético.
- [x] S12 · testes automatizados, recuperação em cópia, monitor e decisão por pacote. O aceite integral de cada etapa continua no quadro.
