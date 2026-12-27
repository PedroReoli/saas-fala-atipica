'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Maximize, Minimize, Printer, RotateCcw, LayoutGrid } from 'lucide-react'
import { audiences, type Audience } from './catalog'
import { decks, media } from './content'

function Visual({ name, example }: { name: string; example?: string }) {
  const asset = Object.hasOwn(media, name) ? media[name as keyof typeof media] : null
  const wide = ['pedro', 'pro', 'institution'].includes(name)
  return <figure className={'pitch-art ' + (asset ? wide ? 'wide' : 'handset' : 'object')}>
    <Image loading="eager" unoptimized src={'/images/' + (asset ? asset[0] : 'slides/' + name + '.png')}
      width={wide ? 1024 : 384} height={wide ? 640 : asset ? 780 : 384} alt={asset?.[1] ?? ''} />
    <figcaption>{example ?? asset?.[2]}</figcaption>
  </figure>
}

export function Deck({ id }: { id: Audience }) {
  const { slides, href, action } = decks[id]
  const [index, select] = useState(0)
  const [full, setFull] = useState(false)
  const [available, enable] = useState(false)
  const [error, warn] = useState(false)
  const frame = useRef<HTMLDivElement>(null)
  const start = useRef<[number, number] | null>(null)
  const last = slides.length - 1
  useEffect(() => {
    const sync = () => {
      const n = Number(location.hash.match(/^#slide-(\d+)$/)?.[1])
      select(n >= 1 && n <= slides.length ? n - 1 : 0)
    }
    const fullscreen = () => setFull(document.fullscreenElement === frame.current)
    enable(Boolean(document.fullscreenEnabled))
    sync()
    window.addEventListener('hashchange', sync)
    document.addEventListener('fullscreenchange', fullscreen)
    return () => {
      window.removeEventListener('hashchange', sync)
      document.removeEventListener('fullscreenchange', fullscreen)
    }
  }, [slides])

  function go(next: number) {
    if (next < 0 || next > last) return
    select(next)
    history.replaceState(history.state, '', '#slide-' + (next + 1))
    const el = frame.current
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' })
    if (el && full) el.scrollTop = 0
  }

  async function toggle() {
    warn(false)
    try {
      if (full) await document.exitFullscreen()
      else await frame.current?.requestFullscreen()
    } catch { warn(true) }
  }

  return <>
    <div ref={frame} className={'pitch deck ' + audiences[id].tone} role="region" aria-label={'Apresentação · ' + audiences[id].name}
      tabIndex={0} onKeyDown={event => {
        if (event.altKey || event.ctrlKey || event.metaKey) return
        const keys = new Map([['ArrowRight', index + 1], ['ArrowLeft', index - 1], ['Home', 0], ['End', last]])
        const target = keys.get(event.key)
        if (target !== undefined) { event.preventDefault(); go(target) }
      }}>
      <div className="deck-top">
        <Link href="/#apresentacoes"><LayoutGrid size={18} /> Apresentações</Link>
        <span>{audiences[id].name}</span>
        <button aria-label="Imprimir ou salvar os sete slides em PDF" title="Imprimir ou salvar em PDF" onClick={() => window.print()}><Printer /></button>
        {available && <button aria-label={full ? 'Sair da tela cheia' : 'Tela cheia'} onClick={toggle}>{full ? <Minimize /> : <Maximize />}</button>}
      </div>
      {error && <p role="status">Tela cheia indisponível neste navegador. Continue pelas setas.</p>}
      <div className="deck-stage" aria-live="polite" aria-atomic="true"
        onTouchStart={e => { start.current = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null }}
        onTouchCancel={() => { start.current = null }}
        onTouchEnd={e => {
          const origin = start.current
          start.current = null
          if (!origin || e.touches.length) return
          const dx = e.changedTouches[0].clientX - origin[0]
          if (Math.abs(dx) > 55 && Math.abs(dx) > 1.5 * Math.abs(e.changedTouches[0].clientY - origin[1]))
            go(index + (dx < 0 ? 1 : -1))
        }}>
        {slides.map(([chapter, heading, text, image, example], i) =>
          <div key={chapter} className="pitch-slide" hidden={i !== index}>
            <div className="pitch-copy">
              <div className="pitch-print">FalaAtípica · {audiences[id].name}</div>
              <p className="pitch-chapter">{String(i + 1).padStart(2, '0')} · {chapter}</p>
              {i === index ? <h1>{heading}</h1> : <h2>{heading}</h2>}<p>{text}</p>
              {i === last && <Link className="button" href={href}>{action} <ArrowRight size={18} /></Link>}
              {i === last && <div className="pitch-print">Versão de teste · Dados fictícios<br />Pesquisa do projeto · <a href="https://doi.org/10.47385/tudoeciencia.2519.2025">UniFOA, 2026</a></div>}
            </div>
            <Visual name={image} example={example} />
          </div>)}
      </div>
      <div className="deck-controls">
        <button aria-label="Slide anterior" disabled={!index} onClick={() => go(index - 1)}><ArrowLeft /></button>
        <div className="deck-meter">
          <span>{index + 1} / {slides.length}</span>
          <progress value={index + 1} max={slides.length} aria-label="Progresso da apresentação" />
        </div>
        <button onClick={() => go(index === last ? 0 : index + 1)}>
          {index === last ? <>Rever <RotateCcw /></> : <>Próximo <ArrowRight /></>}
        </button>
      </div>
    </div>
    <div className="wrap deck-notes">
      <p>Prévias com dados fictícios. As telas podem mudar durante o piloto. As atividades não substituem avaliação profissional.</p>
      <details><summary>Roteiro e fontes</summary>
        <ol>{slides.map(([, title], i) => <li key={title}><button onClick={() => {
          go(i)
          frame.current?.focus()
          frame.current?.scrollIntoView()
        }}>{title}</button></li>)}</ol>
        <p>O <a href="https://doi.org/10.47385/tudoeciencia.2519.2025">artigo do UniFOA</a> descreve o protótipo. A <a href="https://mhealth.jmir.org/2025/1/e59992">revisão de intervenções digitais</a> discute limites da evidência. A <a href="https://pubmed.ncbi.nlm.nih.gov/39666897/">revisão sobre ensino em situações naturais</a> orientou as ideias em família. Nenhuma delas comprova eficácia clínica desta versão.</p>
        <p><Link href="/ciencia/">Consultar a bibliografia comentada</Link> · <Link href="/jogos/">Experimentar as atividades</Link></p>
      </details>
    </div>
  </>
}
