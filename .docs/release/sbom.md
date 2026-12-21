# Inventário local das dependências npm

[Documentação](../README.md) / [Infraestrutura e versões](README.md)

Com Node.js na raiz, execute `node scripts/release/sbom.mjs`. A saída é JSON no formato CycloneDX 1.5. Para guardar uma cópia, redirecione a saída para um arquivo novo em diretório privado de evidências fora do clone. O comando não instala pacotes, consulta serviços ou lê credenciais. Execute `node --test scripts/release/sbom.test.mjs` para conferir os invariantes locais.

O [gerador](../../scripts/release/sbom.mjs) lê os nove package-lock.json v3 da raiz, dos sete produtos em Apps e da automação de navegador. Cada aplicação registra a impressão SHA-256 do lockfile e contém seus componentes, com identificador por projeto e posição, versão, PURL, integridade convertida para hexadecimal e licença declarada quando disponível. O mesmo pacote pode aparecer em mais de um projeto ou posição. As entradas de desenvolvimento continuam no documento com escopo excluded. Dependências opcionais podem variar conforme o sistema operacional.

Este é um inventário dos lockfiles. O script não inspeciona binários, camadas Docker, SDKs nativos ou pacotes do sistema operacional. Não valida assinatura de fornecedor, vulnerabilidades, licenças ou o esquema CycloneDX completo. Ao adicionar um novo projeto npm, inclua-o na lista de projetos e atualize a verificação.
