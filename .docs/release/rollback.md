# Planejamento de retorno de versão no Docker

[Documentação](../README.md) / [Infraestrutura e versões](README.md)

O [planejador](../../deploy/docker/rollback.mjs) lê metadados JSON pela entrada padrão. Ele não acessa o daemon, o banco, os volumes nem a rede. Não executa a troca, não autoriza migrações e não restaura cópias. Funciona com Node.js no clone do produto.

## Preservar os manifestos

Para cada compilação, guarde a etiqueta estável no formato v1.2.3, o domínio exato usado no build e o inventário privado das imagens finais daquele ambiente. Use uma lista JSON com os campos Docker Id, Os, Architecture e RepoTags. Não inclua variáveis de ambiente ou dados de clientes. Os IDs abaixo são ilustrativos.

```json
[
  {"Id":"sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","Os":"linux","Architecture":"amd64","RepoTags":["fala-api:v1.2.3"]},
  {"Id":"sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","Os":"linux","Architecture":"amd64","RepoTags":["fala-web:v1.2.3"]}
]
```

Na revisão exata que gerou essas imagens, execute em terminal privado com caminhos externos ao clone. Use arquivos de saída novos.

```bash
node deploy/docker/rollback.mjs manifest v1.2.3 localhost < "$INVENTARIO" > "$MANIFESTO"
```

O manifesto vincula as duas imagens ao domínio declarado, à plataforma, à versão e à impressão SHA-256 das migrações locais normalizadas pela mesma convenção do servidor. Preserve-o com a revisão e os artefatos. Nunca reconstrua o manifesto de uma versão anterior usando os arquivos da versão nova.

## Conferir uma proposta

Monte um único objeto JSON em arquivo privado fora do repositório. A entrada admite no máximo 2 MiB. Use apenas evidências conferidas por quem opera o ambiente.

| Campo | Evidência |
| --- | --- |
| current e target | Objetos dos manifestos preservados para a versão atual e a anterior, respectivamente |
| images | Lista de imagens disponíveis para as duas versões no host, no formato acima |
| running | Objeto com api, web e snapshots contendo os IDs SHA-256 das imagens realmente usadas pelos três serviços. web corresponde ao gateway |
| database | Lista de objetos version, name e checksum correspondente a `SELECT version, name, checksum FROM schema_migrations ORDER BY version` em relatório autorizado. Use todas as linhas em ordem, sem dados de negócio |
| backup | Objeto com verifiedAt em UTC no formato 2026-12-21T10:00:00.000Z e schemaSha256 da cópia recuperada em ensaio. Calcule este último com a função exportada schema(linhas).sha256 sobre as linhas da cópia |

```bash
node deploy/docker/rollback.mjs plan < "$EVIDENCIAS"
node --test deploy/docker/rollback.test.mjs
```

A saída de sucesso tem status revisao-manual e applied falso. Uma divergência, destino mais novo, etiqueta ambígua ou verificação de cópia há mais de 24 horas bloqueia o plano com saída 1. Qualquer diferença de migração exige outro plano de recuperação, incluindo conciliação das gravações posteriores. Não reduza a versão registrada no banco.

O resultado depende da autenticidade e atualidade das evidências fornecidas. Ele não prova a procedência das imagens, a integridade física do banco nem a compatibilidade de dados, chaves, configurações ou aplicativos instalados. Antes de qualquer ação, repita a coleta, valide os artefatos em ambiente isolado e obtenha revisão humana. Consulte o [guia Docker](docker.md).
