# Casos de roteamento entre skills vizinhas

Estado: preparados, ainda não executados em comparação comportamental. Registrar modelo, versão, ferramentas, skill escolhida, justificativa e falso positivo/negativo.

| Prompt resumido | Skill esperada | Não escolher primeiro | Motivo |
| --- | --- | --- | --- |
| “Defina os gates e ambientes antes de criarmos o pipeline.” | `cicd` | `ci-cd` | planejamento/requisitos, sem edição de workflow |
| “Edite `.github/workflows/ci.yml` e valide os jobs.” | `ci-cd` | `cicd`, `deploy` | implementação GitHub Actions no repositório |
| “Prepare Dockerfile e estratégia de publicação no Railway.” | `deploy` | `cicd` | empacotamento e plataforma de deploy |
| “Escreva testes para esta função pura e seus limites.” | `testes-unitarios` | `testar` | unidade isolada |
| “Monte estratégia unitária, integração e E2E para o produto.” | `testar` | `testes-unitarios` | suíte e gates abrangentes |
| “Modele login OAuth, refresh, revogação e RBAC.” | `auth-seguranca` | `security`, `cyber-defense` | identidade/sessão/autorização |
| “Corrija XSS, CSRF e validação desta API.” | `security` | `auth-seguranca` | remediação ampla da aplicação |
| “Endureça o host contra brute force e melhore detecção.” | `cyber-defense` | `security` | hardening e resposta operacional |
| “Mapeie base legal e direitos do titular.” | `lgpd` | skills de segurança | privacidade e governança legal |
| “Audite esta URL em SEO, velocidade, WCAG e conversão.” | `auditoria-site` | skills especializadas isoladas | diagnóstico multidisciplinar |
| “Só o LCP desta página piorou; encontre a causa.” | `otimizar`/`react-performance` | `auditoria-site` | problema de performance delimitado |
| “Revise canonicals, sitemap e robots.” | `seo-tecnico` | `auditoria-site` | SEO técnico delimitado |

## Gate

O roteamento passa quando todos os prompts selecionam a skill esperada ou justificam composição explícita, sem carregar automaticamente skills vizinhas. A tabela não equivale a execução.
