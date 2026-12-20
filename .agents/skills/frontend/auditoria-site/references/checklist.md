# Checklist de auditoria de site

Marque cada item como `confirmado`, `não encontrado`, `não aplicável` ou `não executado` e anexe evidência.

## SEO técnico e indexação

- URL inexistente retorna `404`/`410`, e não a aplicação com `200`.
- HTTP e host alternativo redirecionam em uma cadeia curta para a versão canônica HTTPS.
- HTML inicial contém título, conteúdo principal e H1 útil quando indexação é objetivo.
- cada página indexável tem canonical coerente com a própria URL ou estratégia documentada.
- títulos e descrições são específicos; não há canonicals de todas as páginas para a home.
- barra final, maiúsculas, parâmetros e variantes têm política consistente.
- `robots.txt` é texto válido, não HTML da aplicação, e aponta para sitemap quando aplicável.
- sitemap responde corretamente, usa URLs canônicas e cobre páginas indexáveis relevantes.
- `og:image` é absoluto, acessível, representativo e não um favicon improvisado.

## Performance e estabilidade

- imagens usam dimensões, formato/tamanho adequado e variantes responsivas;
- fontes/ícones não carregam pacotes desproporcionais ao uso;
- vídeo hero tem justificativa, poster, política mobile e carregamento controlado;
- assets versionados usam cache adequado e HTML preserva revalidação coerente;
- imagens, embeds, anúncios e conteúdo assíncrono reservam espaço contra CLS;
- console não mostra falhas de hidratação, recursos, promises ou erros recorrentes;
- LCP, CLS e INP são medidos com contexto; laboratório e campo são separados.

## Conteúdo e credibilidade

- claims numéricos têm fonte, data, população e contexto;
- razão social/CNPJ, contato e registro regulatório aparecem quando necessários ao negócio;
- não há lorem ipsum, nomes, links ou depoimentos de template;
- idioma, moeda, datas e termos seguem pt-BR ou a localidade definida;
- páginas de serviço respondem problema, solução, prova, processo, limites e próximo passo.

## Conversão

- no mobile, proposta de valor e ação primária aparecem sem caça ao CTA;
- CTAs descrevem a ação; WhatsApp/e-mail podem levar contexto sem expor dados sensíveis;
- telefone, e-mail, endereço e redes são acionáveis e fáceis de encontrar;
- prova social é específica, verificável e autorizada;
- formulários indicam obrigatoriedade, erro, privacidade e sucesso sem dark patterns.

## Acessibilidade

- texto normal atende 4.5:1 e texto grande 3:1, salvo exceções válidas da WCAG;
- controles têm nome, papel e estado acessíveis; inputs possuem label;
- iframes têm título; imagens informativas têm alternativa útil;
- headings refletem hierarquia e não apenas tamanho visual;
- teclado, foco visível, zoom e reflow/mobile não cortam conteúdo essencial.

## Dados estruturados

- JSON-LD é JSON válido, usa tipo adequado e representa conteúdo visível real;
- organização/local business, endereço, telefone, URL e perfis coincidem com o site;
- propriedades recomendadas só são usadas quando verdadeiras e sustentáveis.

## Reteste mínimo

- repetir HTTP/redirect/404/canonical/robots/sitemap;
- repetir viewport mobile, teclado, console e caminho de conversão;
- medir novamente os mesmos cenários de performance;
- confirmar que a correção não criou regressão em página vizinha.
