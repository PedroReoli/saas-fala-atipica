const { chromium } = require('playwright')
const { resolve, join } = require('node:path')
const { mkdirSync, writeFileSync } = require('node:fs')
const icons = { ...require('./animals.cjs'), ...require('./objects.cjs') }
const { ink } = require('./shapes.cjs')
const target = resolve(process.argv[2] || 'artifacts/pictogramas')
async function render() {
  mkdirSync(target, {recursive:true})
  const browser = await chromium.launch({executablePath:process.env.CHROME})
  try {
    const page = await browser.newPage({viewport:{width:840,height:760}})
    const cells = []
    const labels = { maca:'maçã', passaro:'pássaro', sofa:'sofá', arvore:'árvore' }
    for (const [name, body] of Object.entries(icons)) {
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="384" height="384"><g stroke="'+ink+'" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">'+body+'</g></svg>'
      const src = 'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')
      const png = await page.evaluate(async url=>{
        const icon = new Image()
        icon.src = url
        await icon.decode()
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 384
        const ctx = canvas.getContext('2d')
        ctx.drawImage(icon,0,0)
        const pixels = ctx.getImageData(0,0,384,384).data
        let painted = 0
        for(let i=3; i<pixels.length; i+=4) {
          if(!pixels[i]) continue
          const x = (i>>2)%384, y = Math.floor((i>>2)/384)
          if(x===0 || y===0 || x===383 || y===383) throw Error('Traço recortado')
          painted++
        }
        if(painted<2500) throw Error('Figura vazia')
        return canvas.toDataURL().split(',')[1]
      }, src)
      writeFileSync(join(target,name+'.png'), Buffer.from(png,'base64'),{flag:'wx'})
      cells.push('<figure><img src="'+src+'"><figcaption>'+(labels[name] || name)+'</figcaption></figure>')
    }
    await page.setContent('<style>body{margin:0;display:grid;grid-template-columns:repeat(6,1fr);background:#f4f6ff;color:#054776;font:600 15px sans-serif}figure{margin:5px;background:white;border-radius:16px;text-align:center;height:140px}img{width:106px;height:106px;margin:4px}</style>'+cells.join(''))
    await page.screenshot({path:join(target,'catalogo.png'),fullPage:true})
    console.log(cells.length,'pictogramas')
  } finally {await browser.close()}
}
render().catch(error=>{console.error(error);process.exitCode=1})
