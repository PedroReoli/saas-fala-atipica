import { useEffect, useRef, useState } from 'react'
import { z } from 'zod'
import type { Account, Request } from '../model'

const result = z.strictObject({ id: z.string(), secret: z.string().regex(/^[A-Z2-7]{32}$/) })

export function Authenticator({ account, request, close }: {
  account: Account
  request: Request
  close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  const [secret, show] = useState('')
  const [error, warn] = useState('')
  useEffect(() => { dialog.current?.showModal() }, [])
  useEffect(() => {
    if (!secret) return
    const timer = window.setTimeout(close, 90000)
    return () => window.clearTimeout(timer)
  }, [secret, close])

  async function provision(data: FormData) {
    if (busy || secret) return
    setBusy(true)
    warn('')
    try {
      const saved = await request('accounts/' + encodeURIComponent(account.id) + '/authenticator', result,
        { otp: data.get('otp'), verified: data.has('verified') })
      if (saved.id !== account.id) throw Error()
      show(saved.secret)
    } catch {
      warn('Não foi possível confirmar a emissão. Confira a conta e use o próximo código do administrador antes de tentar de novo.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <dialog aria-labelledby="factor-title" ref={dialog} onCancel={e => { e.preventDefault(); if (!busy) close() }}>
      <h2 id="factor-title">Autenticador da conta</h2>
      <p>{account.name} · {account.email}</p>
      {secret ? (
        <>
          <p role="status">Sessões encerradas. A chave aparece só aqui por 90 segundos.</p>
          <p>Oriente o titular a adicionar uma chave manual no autenticador em modo por tempo, com seis dígitos e intervalo de 30 segundos. Use um canal privado separado da senha.</p>
          <code style={{ overflowWrap: 'anywhere' }}>{secret}</code>
          <div className="actions"><button onClick={close}>Ocultar e fechar</button></div>
        </>
      ) : (
        <form onSubmit={e => { e.preventDefault(); void provision(new FormData(e.currentTarget)) }}>
          <p>Gerar uma chave invalida a anterior e encerra as sessões desta pessoa.</p>
          <label><input type="checkbox" name="verified" required /> Confirmei a identidade do titular por canal privado.</label>
          <label>Novo código do administrador
            <input name="otp" inputMode="numeric" pattern="[0-9]{6}" required maxLength={6} autoComplete="one-time-code" />
          </label>
          <small>Aguarde o próximo código se acabou de entrar.</small>
          {error && <p role="alert">{error}</p>}
          <div className="actions">
            <button type="button" className="light" disabled={busy} onClick={close}>Cancelar</button>
            <button disabled={busy}>Gerar nova chave</button>
          </div>
        </form>
      )}
    </dialog>
  )
}
