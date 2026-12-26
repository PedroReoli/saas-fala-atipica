# Próxima entrega · homologação

[Piloto e Android 041](.SPRINTS/24-pilot.md) · [Rodada local 037–040](.SPRINTS/23-product.md) · [Rodada local 026–036](.SPRINTS/13-22-local.md) · Revisar o [inventário de impacto](.docs/privacy/impacto.md), a custódia e a retenção com responsáveis designados. A candidata anterior permanece histórica.

**S12 EM VALIDAÇÃO · publicação BLOQUEADA.** A [candidata 654f624](.docs/release/producao.md) usa dados sintéticos. Ver [quadro](.SPRINTS/README.md), [checkpoint](.SPRINTS/context.md) e [evidências](.SPRINTS/12-release.md).

## Rodada local de 21/12/2026

- [ ] Ensaiar imagens e volumes do [Docker](.docs/release/docker.md) em ambiente autorizado. A configuração passou. O daemon não estava acessível. Conferir disco, HTTPS, WSS, reinício, backup independente e restauração antes da liberação.
- [ ] Validar [avatar, PIN e cofre web](.docs/product/avatar.md), linguagem dos símbolos, áudio, armazenamento nativo e alertas internos com famílias e profissionais.
- [ ] Formalizar retenção dos protocolos, eventos de vigência e fila. Ensaiar perda de autenticador e custódia das chaves. Pagamentos externos e integrações de envio estão fora desta entrega.

## Acesso profissional

- [ ] Pedro informou que não há dados anteriores. Na instalação nova, verificar habilitação de profissionais e ensaiar a recuperação em caso de ausência de responsável. A migração 014 suspende aprovações anteriores e exige revalidação pelo Admin. Consulte [compatibilidade](.docs/api/compatibilidade.md).
- [ ] Definir preço, renovação, tratamento de cancelamentos e canal de suporte. O painel de operação soma contratos vigentes dos dois perfis e separa recebimentos manuais do PRO. O e-mail abre no aparelho e depende de envio manual.
- [ ] Gerar nova candidata integrada. O pacote 654f624 é anterior às migrações 013 a 041. Não utilizá-lo para estes fluxos.

## Prioridade técnica

- [ ] Mobile · validar em Android e iOS assinados, leitores de tela, reabertura da fila cifrada e atualização sobre registros antigos. Reavaliar as substituições de dependências ao atualizar o Expo. Atualizar o Tutors antes dos jogos.
- [ ] Administração · validar recuperação sob custódia dupla e aprovar o processo de conciliação manual.
- [ ] Privacidade · aprovar finalidade, representação, retenção, expurgo e atendimento de direitos. Validar a proteção da fila em dispositivos compartilhados. Treinar resposta a incidentes e validar custódia da trilha externa.
- [ ] Hospedagem · aprovar máquina, domínios, chaves, montagem externa e políticas de recuperação. Medir capacidade e contenção SQLite na carga prevista. Resolver eventos, limites e revogação distribuídos antes de usar múltiplas réplicas.
- [ ] Engenharia · executar CI remota e validar os [contratos anteriores](.docs/api/compatibilidade.md) nos aparelhos das versões efetivamente distribuídas. Rever a reprodutibilidade ao trocar caminho ou ambiente de build.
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

## Recursos da rodada local

- [x] [Planos, testes comerciais e cupons](.docs/admin/pro-plans.md) por decisão manual. O painel mede pedidos PRO que chegaram à aprovação.
- [x] [Unidades e capacidade](.docs/product/unidades.md) sem ampliar acesso clínico.
- [x] [Conversas](.docs/product/conversas.md) por dupla com autorização revogável no Tutors.
- [x] [Objetivos simultâneos](.docs/product/objetivos.md) com histórico privado por profissional.
- [ ] Validar as regras comerciais e a política de representação e guarda das conversas, revisões e cópias antes de usar dados reais.
