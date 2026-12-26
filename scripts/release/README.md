# Verificação de versões

[Scripts](../README.md) · [Infraestrutura e versões](../../.docs/release/README.md)

| Etapa | Arquivos | Resultado |
| --- | --- | --- |
| Inventário | [Gerador](sbom.mjs) e [testes](sbom.test.mjs) | Dependências declaradas nos lockfiles em CycloneDX |
| Candidata | [Orquestração](verify-candidate.mjs) | Confere a revisão limpa, prepara os sete pacotes, executa as jornadas e grava o manifesto |
| API | [Verificação do pacote](check-server-package.mjs) | Instala a distribuição temporária e confere migrações e rotas |
| Site | [Comparação de hashes](check-site-hashes.mjs) | Compara builds do site gerados para a mesma revisão |

A [rotina de build](../ops/build.mjs) cria os artefatos. A [validação em CI](../../.github/workflows/candidate.yml) também repete o build do site. Consulte o [guia da candidata](../../.docs/operations/operations.md#reproduzir-a-candidata-de-desenvolvimento) antes de executar a sequência completa.

## Fichas Android

Após gerar as [artes e prévias](../browser/README.md), execute `node scripts/release/play-store.mjs artifacts/google-play`. O [validador de fichas](play-store.mjs) confere os cabeçalhos PNG, os identificadores Android, o perfil de produção e os limites dos textos do [guia Android](../../.docs/release/google-play.md). Grava textos pt-BR, hashes das imagens e instruções somente em destinos novos. Guarde o pacote localmente para revisão. A publicação na loja é separada.
