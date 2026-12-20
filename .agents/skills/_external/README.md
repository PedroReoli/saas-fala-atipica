# Skills externas

Este diretório contém skills de terceiros distribuídas ou adaptadas pelo ReoliOS.

- `PROVIDER.json` registra origem, revisão, licença, confiança e política de ativação.
- `LICENSE` preserva a licença upstream quando a redistribuição é permitida.
- `SKILL.md` mantém o nome público da skill; o caminho `_external` não altera seu comando.
- Skills `stable` podem participar do roteamento normal.
- Skills `experimental` exigem solicitação explícita e não devem ser autoacionadas.
- Fontes sem licença verificável ficam apenas em `.agents/external-skills-catalog.json` e não são copiadas.

Use `reoli externals check` para consultar revisões e `reoli externals update all --dry-run` para auditar uma atualização sem escrever. O atualizador opera somente sobre importações vendorizadas elegíveis, nunca executa código upstream, valida licença, bloqueia artefatos perigosos e mantém adaptações locais em modo manual.
