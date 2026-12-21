import { useEffect, useState } from 'react'
import { z } from 'zod'
import type { Request } from '../model'
const device = z.strictObject({
  id: z.string().regex(/^[0-9a-f]{32}$/),
  account: z.string(),
  role: z.enum(['tutor', 'manager', 'pro', 'kid']),
  client: z.enum(['kids', 'tutors', 'pro', 'institution']).nullable(),
  release: z.string().nullable(),
  version: z.int().positive(),
  created: z.iso.datetime(),
  expires: z.iso.datetime(),
  trustedUntil: z.iso.datetime().nullable(),
})
const page = z.strictObject({ items: device.array().max(25), total: z.int().nonnegative() })
const labels = { kid: 'Criança', manager: 'Gestão', pro: 'Profissional', tutor: 'Responsável' }
const date = (iso: string) => new Date(iso).toLocaleString('pt-BR')
export function Devices({ request }: { request: Request }) {
  const [offset, move] = useState(0)
  const [generation, reload] = useState(0)
  const [data, set] = useState<z.infer<typeof page>>()
  const [error, fail] = useState('')
  const [busy, lock] = useState(false)
  const [notice, say] = useState('')
  function refresh(next = offset) {
    set(undefined)
    fail('')
    move(next)
    reload((n) => n + 1)
  }
  useEffect(() => {
    let active = true
    void request('devices?offset=' + offset, page)
      .then((result) => {
        if (active) set(result)
      })
      .catch((e) => {
        if (active) fail(e.message)
      })
    return () => {
      active = false
    }
  }, [request, offset, generation])
  async function update(row: z.infer<typeof device>, action: 'revoke' | 'recognize' | 'forget') {
    if (
      action === 'revoke' &&
      !window.confirm(
        'Encerrar o acesso selecionado de ' + row.account + '? Dados offline podem permanecer no aparelho.',
      )
    )
      return
    lock(true)
    say('')
    try {
      await request('devices', z.strictObject({ id: z.literal(row.id) }), {
        id: row.id,
        version: row.version,
        action,
      })
      say(action === 'revoke' ? 'Sessão encerrada.' : 'Marcação atualizada.')
      refresh()
    } catch (e) {
      fail(e instanceof Error ? e.message : 'Atualize os acessos.')
    } finally {
      lock(false)
    }
  }
  return (
    <section className="card">
      <h2>Dispositivos e versões</h2>
      <p>
        Uma linha por sessão dos aplicativos na última consulta. A versão é informada pelo cliente. A marca de
        confiança vale apenas nesta sessão, por até uma hora. Confirme a identidade antes de marcar. A marca
        não substitui a autenticação.
      </p>
      <button
        disabled={busy}
        className="light"
        onClick={() => {
          say('')
          refresh()
        }}
      >
        Atualizar acessos
      </button>
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {!data && !error && <p role="status">Consultando acessos…</p>}
      {data && (
        <>
          <p>{data.total} sessão(ões) ativa(s)</p>
          {!data.items.length && <p>Nenhuma sessão nesta página.</p>}
          {data.items.map((row) => (
            <article key={row.id} className="card">
              <h3 style={{ overflowWrap: 'anywhere' }}>
                {labels[row.role]} · {row.account}
              </h3>
              <p>
                {row.client ? row.client + ' · ' + row.release : 'Versão não informada'} · Acesso{' '}
                {row.id.slice(0, 8)}
              </p>
              <p>
                Entrada em {date(row.created)} · Expira em {date(row.expires)}
              </p>
              <p>
                {row.trustedUntil ? 'Reconhecido até ' + date(row.trustedUntil) : 'Sem marca de confiança'}
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <button
                  disabled={busy}
                  className="light"
                  onClick={() => void update(row, row.trustedUntil ? 'forget' : 'recognize')}
                >
                  {row.trustedUntil ? 'Retirar confiança' : 'Reconhecer sessão'}
                </button>
                <button disabled={busy} onClick={() => void update(row, 'revoke')}>
                  Encerrar acesso
                </button>
              </div>
            </article>
          ))}
          {offset > 0 && (
            <button disabled={busy} onClick={() => refresh(offset - 25)}>
              Anterior
            </button>
          )}
          {offset + 25 < data.total && (
            <button disabled={busy} onClick={() => refresh(offset + 25)}>
              Próxima
            </button>
          )}
        </>
      )}
    </section>
  )
}
