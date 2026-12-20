# Próxima entrega · homologação

**S12 EM VALIDAÇÃO · publicação BLOQUEADA.** A [candidata 654f624](.docs/producao.md) usa dados sintéticos. Ver [quadro](.SPRINTS/README.md), [checkpoint](.SPRINTS/context.md) e [evidências](.SPRINTS/12-release.md).

## Acesso profissional

- [ ] Antes de migrar, conciliar os vínculos legados, verificar habilitação de profissionais e ensaiar a recuperação em caso de ausência de responsável. A migração 014 suspende aprovações anteriores e exige revalidação pelo Admin. Consulte [compatibilidade](.docs/compatibilidade.md).
- [ ] Definir preço, renovação, tratamento de cancelamentos e canal de suporte. Os contratos institucionais do painel comercial não contabilizam licenças individuais. O e-mail abre no aparelho e depende de envio manual.
- [ ] Gerar nova candidata integrada. O pacote 654f624 é anterior às migrações 013 a 017. Não utilizá-lo para estes fluxos.

## Prioridade técnica

- [ ] Mobile · validar em Android e iOS assinados, leitores de tela, reabertura da fila cifrada e atualização sobre registros antigos. Reavaliar as substituições de dependências ao atualizar o Expo. Atualizar o Tutors antes dos jogos.
- [ ] Administração · validar uma conta real Google e a recuperação sob custódia dupla. Aprovar regras comerciais e escolher provedor de cobrança, conciliação e emissão.
- [ ] Privacidade · aprovar finalidade, representação, retenção, expurgo e atendimento de direitos. Definir proteção da fila web e das rodadas anteriores. Treinar resposta a incidentes e validar custódia da trilha externa.
- [ ] Hospedagem · aprovar máquina, domínios, chaves, montagem externa e políticas de recuperação. Medir capacidade e contenção SQLite na carga prevista. Resolver eventos, limites e revogação distribuídos antes de usar múltiplas réplicas.
- [ ] Engenharia · executar CI remota e validar os [contratos anteriores](.docs/compatibilidade.md) nos aparelhos das versões efetivamente distribuídas. Rever a reprodutibilidade ao trocar caminho ou ambiente de build.
- [ ] Operação · validar Windows com Maia e entrega ao plantão real. Ativar os serviços em destino aprovado e ensaiar restauração fora do host com metas de tempo e perda acordadas.
- [ ] Produto e privacidade · validar com os quatro públicos, revisar voz, imagens, caixa de atendimento, consentimento, controle do adulto, dados locais e limites dos indicadores institucionais.

## Entregas verificadas nesta rodada

- [x] Site móvel com jogo de sílabas, seleção de perfil e navegação inferior. Marca revisada nas seis interfaces. Preview e Push cadastrados no projeto T3.
- [x] Administração com MFA, recuperação e bloqueio após rotação. Serviço persistente com migração explícita e ensaio de reinício.
- [x] Exportação de auditoria e cópias verificadas em dois volumes sintéticos. Testes do alerta com receptor simulado.
- [x] Auditoria npm em oito diretórios e geração dos quatro pacotes JavaScript nativos sem assinatura.

- [x] Expansão · Expo 57, cinco jogos adicionais, cinco modelos profissionais, resumo familiar e filtros institucionais.
- [x] Operações · Admin, licenças, protocolos, backup cifrado, aumento de versão e homologação privada em HTTPS/WSS.

- [x] S01–S04 · diagnóstico, documentação, operações e builds locais em Linux.
- [x] S05–S06 · servidor v1, isolamento, persistência transacional e componentes de interface.
- [x] S07–S11 · quatro experiências autenticadas e site estático em ambiente sintético.
- [x] S12 · testes automatizados, recuperação em cópia, monitor e decisão por pacote. O aceite integral de cada etapa continua no quadro.
