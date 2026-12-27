'use client'

import Image from 'next/image'
import { useState } from 'react'
import { locations, play, start, type Challenge } from './play'
import styles from './games.module.css'

export default function Demo({ task, pictures }: { task: Challenge; pictures: [string, string][] }) {
  const [state, setState] = useState(start)
  const { selected, done, feedback, open } = state
  const picture = ([src, alt]: [string, string]) => (
    <Image key={src} src={'/images/' + src + '.png'} width={140} height={140} alt={alt} />
  )
  const sequence = task.mode === 'basket' || (task.mode === 'order' && task.answer.length > 1)
  return (
    <div className={styles.demo} role="group" aria-label={task.prompt}>
      {task.mode === 'map' ? (
        <div className={styles.map} role="img" aria-label={'Pássaro ' + locations[state.position] + '. Ninho embaixo à direita.'}>
          {locations.map((place, index) => (
            <span key={place}>{state.position === index ? picture(pictures[0]) : index === 3 && 'Ninho'}</span>
          ))}
        </div>
      ) : (
        <div className={styles.pictures}>{pictures.map(picture)}</div>
      )}
      <h3>{task.prompt}</h3>
      {sequence && <p>{selected.length ? selected.map(i => task.options[i]).join(' • ') : 'Escolha uma peça para começar.'}</p>}
      <div className={styles.options}>
        {task.options.map((option, i) => {
          const visible = selected.includes(i) || open.includes(i)
          const locked = done || selected.includes(i) || (open.length === 1 && open.includes(i))
          return (
            <button key={i} type="button" aria-disabled={locked} onClick={() => setState(current => play(task, current, i))}>
              {task.mode === 'pairs' ? 'Carta ' + (i + 1) + (visible ? ' · ' + option : '') : option}
            </button>
          )
        })}
      </div>
      <p role="status" aria-atomic="true">{feedback || 'Pode tentar quantas vezes quiser.'}</p>
      <button type="button" className={styles.reset} onClick={() => setState(start)}>Recomeçar</button>
    </div>
  )
}
