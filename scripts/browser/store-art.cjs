// Composição local com a marca do repositório. Nenhuma fonte ou imagem remota.
const { chromium } = require('playwright')
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs')
const { resolve, join } = require('node:path')
const assert = require('node:assert/strict')

async function build() {
  assert.ok(process.argv[2], 'Informe um diretório para o material da loja.')
  const browser = await chromium.launch({ executablePath:process.env.CHROME })
  try {
    for (const app of ['Kids', 'Tutors']) {
      const out = resolve(process.argv[2], app, 'arte')
      mkdirSync(resolve(out, '..'), {recursive:true})
      mkdirSync(out)
      const kids = app === 'Kids'
      const paper = kids ? '#fff3cc' : '#dbf6ef'
      const ink = kids ? '#054776' : '#075548'
      const marker = kids ? '#ffca35' : '#52ddbc'
      const logo = readFileSync(resolve(__dirname,'../../Apps',app,'assets/falaatipica-logo.png')).toString('base64')
      const page = await browser.newPage()
      const src = 'data:image/png;base64,' + logo
      const base = '<style>*{margin:0;box-sizing:border-box}body{overflow:hidden;font-family:"Liberation Sans",sans-serif;display:grid;place-items:center;height:100vh}</style>'
      async function render(file, width, height, html, transparent = false) {
        await page.setViewportSize({width,height})
        await page.setContent(base + html)
        await page.evaluate(() => Promise.all([...document.images].map(image=>image.decode())))
        // O ícone da loja exige quatro canais mesmo com o fundo opaco.
        const bytes = file === 'icone' ? Buffer.from(await page.evaluate(() => {
          const canvas = document.createElement('canvas')
          canvas.width = canvas.height = 512
          const ctx = canvas.getContext('2d')
          ctx.fillStyle = getComputedStyle(document.body).backgroundColor
          ctx.fillRect(0, 0, 512, 512)
          ctx.drawImage(document.images[0], 61, 61, 390, 390)
          return canvas.toDataURL().split(',')[1]
        }), 'base64') : await page.screenshot({omitBackground:transparent})
        assert.equal(bytes[25], file === 'destaque' ? 2 : 6)
        assert.equal(bytes.readUInt32BE(16),width)
        assert.equal(bytes.readUInt32BE(20),height)
        if (width === 512) assert.ok(bytes.length <= 1024 * 1024)
        writeFileSync(join(out,file+'.png'),bytes,{flag:'wx'})
      }
      await render('icone',512,512,`<style>body{background:${paper}}</style><img width="390" src="${src}">`)
      await render('primeiro-plano',1024,1024,`<img width="560" src="${src}">`,true)
      const motif = kids
        ? '<path d="M0 -43 13 -14 44 -11 21 10 27 42 0 25 -27 42 -21 10 -44 -11 -13 -14Z"/>'
        : '<path d="M0 36C-105 -25 -25 -63 0 -23C25 -63 105 -25 0 36"/>'
      await render('destaque',1024,500,`
        <style>body{background:${ink};color:#fff}svg{position:absolute;inset:0}
        main{position:absolute;left:115px;top:162px;font-weight:bold;letter-spacing:-4px;font-size:84px}
        span{display:block;color:${marker};font-size:70px;letter-spacing:-2px}
        img{position:absolute;left:621px;top:120px;width:264px;transform:rotate(-7deg)}</style>
        <svg viewBox="0 0 1024 500">
          <circle cx="752" cy="248" r="187" fill="${paper}"/>
          <path d="M-40 410Q133 280 247 535H-40" fill="#ffffff12"/>
          <path d="M708 -72Q929 -34 1072 247" fill="none" stroke="#ffffff18" stroke-width="86"/>
          <g fill="${marker}" transform="translate(544 120) rotate(-16) scale(.65)">${motif}</g>
          <g fill="${marker}" transform="translate(914 396) rotate(12) scale(.9)">${motif}</g>
          <g fill="${marker}" transform="translate(153 74) rotate(12) scale(.33)">${motif}</g>
          <circle cx="475" cy="385" r="11" fill="#f68b72"/>
          <circle cx="570" cy="357" r="6" fill="#fff"/>
        </svg>
        <main>FalaAtípica<span>${app}</span></main><img src="${src}">`)
      await page.close()
    }
  } finally { await browser.close() }
}
build().catch(error=>{ console.error(error); process.exitCode=1 })
