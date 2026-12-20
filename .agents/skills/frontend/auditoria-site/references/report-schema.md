# Contrato do relatório

## Escopo

- URL base, páginas amostradas, data/hora, ambiente e localidade;
- ferramentas, versões, viewport, rede/CPU e autenticação;
- itens fora do escopo e limitações.

## Tabela de achados

| Campo | Conteúdo |
| --- | --- |
| ID | Identificador estável, como `SEO-001` |
| Severidade | crítica, alta, média, baixa ou informativa |
| Estado | confirmado, provável, não executado ou resolvido em reteste |
| Área | SEO, performance, conteúdo, CRO, acessibilidade ou schema |
| Página/elemento | URL e seletor/recurso quando possível |
| Evidência | status, trecho, captura, medição ou log observado |
| Impacto | efeito para usuário, negócio, indexação ou manutenção |
| Reprodução | passos mínimos determinísticos |
| Recomendação | mudança específica, sem prescrever stack não confirmada |
| Reteste | condição binária/mensurável de encerramento |

## Severidade

- **Crítica:** bloqueia operação/conversão principal, expõe dano grave ou afeta quase todo o site.
- **Alta:** impede indexação/acesso/uso relevante ou causa perda material provável em páginas centrais.
- **Média:** degrada descoberta, confiança, acessibilidade ou desempenho com contorno possível.
- **Baixa:** impacto localizado ou melhoria de qualidade sem bloqueio.
- **Informativa:** observação ou oportunidade sem defeito demonstrado.

Não derive severidade apenas de score automatizado. Declare alcance e confiança.
