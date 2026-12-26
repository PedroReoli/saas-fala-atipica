import { useState } from 'react'
import { z } from 'zod'
import { Button, Field, Notice } from '../../../shared/web'
import { message, type Client } from './client'

const level = z.int().min(1).max(3)
const schema = z.strictObject({ min: level, max: level, adaptive: z.boolean(), revision: z.uuid().nullable() })
type Settings = z.infer<typeof schema>

export function Difficulty({ client, childId }: { client: Client; childId: string }) {
  const [value, edit] = useState<Settings>()
  const [status, setStatus] = useState('')
  const [error, fail] = useState('')
  const [busy, lock] = useState(false)
  async function refresh(save = false) {
    if (busy) return
    lock(true)
    setStatus('')
    fail('')
    try {
      const path = '/children/' + childId + '/care-plan/difficulty'
      const raw = save ? await client.request(path, 'POST', value) : await client.request(path)
      edit(schema.parse(raw))
      if (save) setStatus('Limites salvos. O Kids vai consultar as preferências na próxima sincronização.')
    } catch (e) {
      fail(message(e))
      if (!save) edit(undefined)
    } finally {
      lock(false)
    }
  }
  return <details className="practice-card" onToggle={e => {
    if (e.currentTarget.open && !value) void refresh()
  }}>
    <summary>Níveis dos jogos no Kids</summary>
    <div className="stack">
      <p>A equipe usa uma configuração por criança. Para fixar um nível, use o mesmo valor nos dois limites.</p>
      {value && <div className="row">
        <Field label="Adaptação">
          <select disabled={busy} value={Number(value.adaptive)} onChange={e => {
            edit({ ...value, adaptive: e.target.value === '1' })
            setStatus('')
          }}>
            <option value="0">Preferência local</option>
            <option value="1">Adaptar durante o jogo</option>
          </select>
        </Field>
        {(['min','max'] as const).map(key =>
          <Field key={key} label={key === 'min' ? 'Mínimo' : 'Máximo'}>
            <select disabled={busy} value={value[key]} onChange={e => {
              edit({ ...value, [key]: Number(e.target.value) })
              setStatus('')
            }}>
              {[1,2,3].map(n => <option key={n} value={n}>Nível {n}</option>)}
            </select>
          </Field>)}
      </div>}
      {value && value.min > value.max && <Notice state="info">Ajuste o máximo para incluir o nível mínimo.</Notice>}
      {status && <Notice state="success">{status}</Notice>}
      {error && <Notice state="error">{error}</Notice>}
      <div className="row">
        <Button disabled={!value || value.min > value.max} busy={busy} onClick={() => void refresh(true)}>Salvar níveis</Button>
        <Button variant="secondary" disabled={busy} onClick={() => void refresh()}>Reler configuração</Button>
      </div>
    </div>
  </details>
}
