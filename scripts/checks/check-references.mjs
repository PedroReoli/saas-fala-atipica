import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const base = new URL('../../', import.meta.url)
const read = file => readFileSync(new URL(file, base), 'utf8')
const folder = '.docs/references/'
// Revisar cada novo destino antes de permitir tráfego na conferência opcional.
const hosts = new Set(`
bibliotecadigital.mj.gov.br bvsms.saude.gov.br caddyserver.com cheatsheetseries.owasp.org
conferencias.unifoa.edu.br developers.google.com docs.bvsalud.org docs.expo.dev
docs.moodle.org doi.org expo.dev expressjs.com
files.eric.ed.gov github.com hanen.org ies.ed.gov
livrosdigitais.martinsfontespaulista.com.br mhealth.jmir.org orcid.org periodicos.uepa.br
periodicos.ufsm.br play.google.com pubmed.ncbi.nlm.nih.gov rsdjournal.org
site.cfp.org.br sme.suzano.sp.gov.br socket.io support.google.com
support.khanacademy.org support.simplepractice.com tecnologiaassistiva.civiam.com.br www.aafp.org
www.aota.org www.asha.org www.assistiveware.com www.cdc.gov
www.correiodamanha.com.br www.fonoaudiologia.org.br www.gov.br www.healthychildren.org
www.in.gov.br www.littlebeespeech.com www.planalto.gov.br www.rfc-editor.org
www.sqlite.org www.unicef.org www.unifoa.edu.br www.uspreventiveservicestaskforce.org
www.w3.org academic.oup.com aquichan.unisabana.edu.co archpedi.jamanetwork.com
jamanetwork.com link.springer.com linkinghub.elsevier.com onlinelibrary.wiley.com
pubs.asha.org uspstf.ahrq.gov di.aerzteblatt.de www.aerzteblatt.de www.cambridge.org
www.frontiersin.org www.tandfonline.com www.sciencedirect.com
`.trim().split(/\s+/))

function destination(url) {
  assert(url.protocol === 'https:' && hosts.has(url.hostname) && !url.port &&
    !url.username && !url.password, 'Destino fora da lista de consulta: ' + url.protocol + '//' + url.host)
  url.hash = ''
  return url.href
}

export function validate(records, bib, abnt) {
  const ids = new Set()
  const urls = new Set()
  const citations = abnt.split(/^## /m).slice(1).filter(s => /^FA\d+\s/.test(s))
  const entries = bib.split(/^@/m).slice(1)
  for (const item of records) {
    const { id, reviewed, url } = item
    assert.match(id, /^FA\d{2,}$/)
    assert(!ids.has(id), 'ID duplicado ' + id)
    ids.add(id)
    for (const key of ['title', 'authors', 'year', 'kind', 'strength', 'limit']) {
      assert(typeof item[key] === 'string' && item[key].trim(), id + ' sem ' + key)
    }
    assert.match(reviewed, /^\d{4}-\d{2}-\d{2}$/)
    assert.equal(new Date(reviewed).toISOString().slice(0, 10), reviewed, id)
    const address = destination(new URL(url))
    assert(!urls.has(address), 'Fonte duplicada ' + id)
    urls.add(address)
    const citation = citations.find(text => text.startsWith(id + '\n'))
    const entry = entries.find(text => text.startsWith('article{' + id + ',') || text.startsWith('misc{' + id + ','))
    assert(citation?.includes(url), 'Conferir ABNT ' + id)
    assert(entry?.includes('url = {' + url + '}') && entry.includes(item.title), 'Conferir BibTeX ' + id)
    if (item.doi) assert(entry.includes('doi = {' + item.doi + '}') && citation.includes(item.doi), 'DOI ' + id)
  }
  assert(ids.size > 0, 'Catálogo vazio')
  assert.equal(citations.length, ids.size, 'Quantidade de fichas ABNT')
  assert.equal(entries.length, ids.size, 'Quantidade de registros BibTeX')
  return { ids, urls }
}

export async function probe(address, request = fetch) {
  let url = new URL(address)
  const signal = AbortSignal.timeout(12000)
  for (let hop = 0; hop <= 4; hop++) {
    const response = await request(destination(url), { signal, redirect: 'manual' })
    await response.body?.cancel()
    if (response.ok) return response.status
    const location = response.headers.get('location')
    if (![301, 302, 303, 307, 308].includes(response.status) || !location)
      throw Error('HTTP ' + response.status)
    url = new URL(location, url)
  }
  throw Error('Redirecionamentos em excesso')
}

async function main() {
  const { ids, urls } = validate(JSON.parse(read('Apps/site/src/references.json')),
    read(folder + 'bibliografia.bib'), read(folder + 'bibliografia.md'))
  const guides = readdirSync(new URL(folder, base)).filter(name => name.endsWith('.md'))
  for (const file of [...guides.map(name => folder + name),
    'Apps/site/src/app/jogos/catalog.ts', 'Apps/site/src/app/ciencia/page.tsx',
    'Apps/Kids/src/games/together.ts', 'Apps/Kids/src/games/new/rules.ts',
    'Apps/Kids/src/games/classic/rounds.ts', 'Apps/Kids/src/games/explore/rules.ts']) {
    const text = read(file)
    for (const [id] of text.matchAll(/\bFA\d{2,}\b/g)) assert(ids.has(id), file + ' cita ' + id)
    for (const [, address] of text.matchAll(/\]\((https?:\/\/[^\s)]+)/g))
      urls.add(destination(new URL(address)))
  }
  console.log(ids.size, 'fontes catalogadas ·', urls.size, 'endereços distintos')
  if (!process.argv.includes('--online')) return
  const queue = [...urls]
  let failed = 0
  async function worker() {
    while (queue.length) {
      const address = queue.shift()
      try {
        console.log(await probe(address), address)
      } catch (error) {
        console.error('Revisar', address, error.cause?.code || error.message)
        failed++
      }
    }
  }
  await Promise.all(Array.from({ length: 3 }, worker))
  console.log(urls.size - failed, 'acessíveis ·', failed, 'para revisão manual')
  if (failed) process.exitCode = 1
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main()
