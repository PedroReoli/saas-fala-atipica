# Rodada de evolução local · 21/12/2026

Pedro autorizou implementar e testar localmente com dados sintéticos, sem serviços externos ou implantação. Estes dez agrupamentos registram a evolução posterior ao sandbox. Não substituem o aceite do [quadro original](README.md).

| Frente | Disponível na árvore de trabalho | Limite |
| --- | --- | --- |
| S13 · Acesso | [Dispositivos](../.docs/admin/dispositivos.md), revogação, [custódia dupla](../.docs/privacy/custodia.md), confirmação de aviso por dupla | Custódia opcional sem ativação real. Não há rotação de chaves pelo painel. |
| S14 · Operação e privacidade | [Central](../.docs/admin/central.md), inspeções, incidentes, manutenção, controle por licença, retenção e [avaliação de impacto](../.docs/privacy/impacto.md) | Decisões do controlador pendentes. Pseudonimização restrita, sem apagar histórico ou contas infantis. |
| S15 · Laboratório | [Demonstração, falhas, vencimento e carga](../.docs/operations/laboratorio.md) | Memória local. Não estima capacidade de hospedagem. |
| S16 · Kids | [Avatar, companheiros, mapa, frases e rotinas](../.docs/product/universo.md) | Cenários, frases e passos personalizados duram uma sessão. |
| S17 · Tutors | [Diário privado, conquistas, rotina compartilhável, resumo e filtros](../.docs/product/familia.md) | Álbum textual e compartilhamento por passo com outro responsável vinculado. |
| S18 · PRO | [Oficina, fila, faltas, séries de consultas e preparação](../.docs/product/studio.md), [observações privadas](../.docs/product/objetivos.md) | Atividades por figuras ou palavras, com conexão, rodadas e prazo. Comparação na página atual. |
| S19 · Institution | [Organograma, marca, salas, equipamentos, reservas, permissões e ocupação](../.docs/product/recursos.md) | Marca local ao painel. A distribuição por unidade não concede acesso clínico automático. |
| S20 · Comercial | [Propostas, contratos, renovações, custos e estornos](../.docs/admin/comercial.md) | Operação manual sem processador de pagamentos. |
| S21 · Entrega | [Inventário dos lockfiles](../.docs/release/sbom.md), [planejador de retorno](../.docs/release/rollback.md) e sinal de backup | Planejamento offline. Sem troca de imagens, varredura externa ou restauração no destino. |
| S22 · Verificação | [Resultados](evidencias/local/execucao.txt) e [inventário de arquitetura](evidencias/local/arquitetura.json) | Navegador local, sem aparelho físico e sem aceite de produção. |

## Evidência e pendências

A migração comercial 031 precisou de correção na declaração da restrição SQLite durante a integração. A rodada final da API passou do banco vazio até 036. O painel passou a medir o volume do arquivo SQLite e exibe indisponibilidade quando o banco está em memória. O build e o cenário administrativo foram repetidos. Consulte a [compatibilidade](../.docs/api/compatibilidade.md) antes de atualizar clientes.

O inventário estático não apontou violações nas fronteiras cobertas. A revisão de tamanho remanescente é o script histórico de usabilidade, fora do escopo desta mudança. Permanecem pendentes a revisão humana de representação, retenção e uso clínico, ensaios com aparelhos e validação de imagens, volumes, recuperação e reversão em ambiente autorizado. Nenhum aceite presumido.
