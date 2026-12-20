'use client'

import { useState, useRef } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import {
  House,
  LayoutGrid,
  Heart,
  Mail,
  ArrowRight,
  RotateCcw,
  Sun,
  Cloud,
  Star,
  ChevronRight,
  Flower2,
} from 'lucide-react'

const links = [
  { href: '/', label: 'Início', Icon: House },
  { href: '/aplicacoes/', label: 'Apps', Icon: LayoutGrid },
  { href: '/sobre/', label: 'Projeto', Icon: Heart },
  { href: '#contato', label: 'Contato', Icon: Mail },
]
export function MobileNav() {
  const path = usePathname()
  return (
    <nav className="mobile-dock" aria-label="Navegação no celular">
      {links.map(({ href, label, Icon }) => (
        <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}>
          <Icon aria-hidden="true" size={22} />
          {label}
        </Link>
      ))}
    </nav>
  )
}
const rounds = [
  { picture: 'gato', name: 'gato', start: 'GA', end: 'TO', options: ['LA', 'TO', 'NA'] },
  { picture: 'bola', name: 'bola', start: 'BO', end: 'LA', options: ['LA', 'NA', 'TO'] },
  { picture: 'banana', name: 'banana', start: 'BANA', end: 'NA', options: ['TO', 'LA', 'NA'] },
]
export function WordPlay() {
  const first = useRef<HTMLButtonElement>(null)
  const [index, change] = useState(0)
  const [choice, choose] = useState('')
  const round = rounds[index]
  const correct = choice === round.end
  const last = index === rounds.length - 1
  return (
    <div className="pocket" role="group" aria-label="Demonstração de jogo">
      <div className="meadow">
        <div className="rounds" role="img" aria-label={'Palavra ' + (index + 1) + ' de 3'}>
          {rounds.map((it, i) => (
            <i key={it.picture} data-on={i <= index} />
          ))}
        </div>
        <Sun className="sun" strokeWidth={2.3} />
        <Cloud className="cloud" strokeWidth={0} />
        <Star className="spark" strokeWidth={0} />
        <Flower2 className="flower" />
        <Flower2 className="bud" />
        <Image
          src={'/images/brincar/' + round.picture + '.png'}
          alt={'Figura de ' + round.name}
          width={180}
          height={180}
          unoptimized
        />
      </div>
      <div className="play-controls">
        <p aria-live="polite" aria-atomic="true">
          {correct
            ? 'Isso! Você formou ' + round.name + '.'
            : choice
              ? 'Quase! Tente outra sílaba.'
              : 'Qual sílaba completa a palavra?'}
        </p>
        <div className="word" aria-hidden="true">
          {round.start}
          <span className={correct ? 'solved' : ''}>{correct ? round.end : '?'}</span>
        </div>
        {correct ? (
          <button
            ref={(button) => {
              if (button && document.activeElement === document.body) button.focus({ preventScroll: true })
            }}
            type="button"
            className="again"
            onClick={() => {
              change((index + 1) % rounds.length)
              choose('')
              requestAnimationFrame(() => first.current?.focus({ preventScroll: true }))
            }}
          >
            {last ? 'Brincar de novo' : 'Próxima palavra'}
            {last ? <RotateCcw /> : <ArrowRight />}
          </button>
        ) : (
          <div className="syllables">
            {round.options.map((s, i) => (
              <button
                ref={i === 0 ? first : null}
                key={s}
                type="button"
                aria-label={'Completar ' + round.start + ' com ' + s}
                data-tried={choice === s}
                onClick={() => choose(s)}
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
export function MobileIntro() {
  return (
    <div className="mobile-intro">
      <p>Jogos de linguagem para crianças, com a família por perto.</p>
      <WordPlay />
      <Link className="see-apps" href="/aplicacoes/">
        Conheça os quatro aplicativos <ChevronRight size={19} />
      </Link>
    </div>
  )
}
