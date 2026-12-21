import { Statement } from './Statement'
import { useEffect, useState, type ReactNode } from 'react'
import { Button, Notice } from '../../../shared/web'
import { message, type Client } from '../clinical/client'
import { contact, readLicense, type License } from './model'

const instructions = {
  none: 'Solicite sua licença para cadastrar pacientes e convidar famílias. A equipe vai conferir sua habilitação em canal privado e combinar as condições pelo e-mail da sua conta.',
  pending:
    'Pedido enviado. A equipe vai entrar em contato pelo e-mail da sua conta. Após a aprovação, atualize a situação para começar.',
  expired: 'Sua licença venceu. Solicite a renovação para retomar os atendimentos.',
  suspended: 'Sua licença está suspensa. Entre em contato com a equipe para conferir a situação.',
}

export function Access({ client, children }: { client: Client; children: ReactNode }) {
  const [license, setLicense] = useState<License>()
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [reload, setReload] = useState(0)
  useEffect(() => {
    let current = true
    client
      .request('/pro/license')
      .then((raw) => {
        if (current) setLicense(readLicense(raw, client.user.id))
      })
      .catch((cause) => {
        if (current) setError(message(cause))
      })
    return () => {
      current = false
    }
  }, [client, reload])
  function refresh() {
    setError('')
    setLicense(undefined)
    setReload((n) => n + 1)
  }
  async function apply() {
    if (sending) return
    setSending(true)
    try {
      const row = readLicense(await client.request('/pro/license', 'POST', {}), client.user.id)
      if (row.status !== 'pending' && row.status !== 'active') throw Error('Solicitação não confirmada')
      setLicense(row)
    } catch (cause) {
      setError(message(cause))
    } finally {
      setSending(false)
    }
  }

  if (error)
    return (
      <Notice state="error" onRetry={refresh}>
        {error}
      </Notice>
    )
  if (!license) return <Notice state="loading" />
  if (license.status === 'active') return <>{children}<Statement client={client} license={license} /></>
  return (
    <section className="panel stack">
      <h1>Licença profissional</h1>
      <p role="status">{instructions[license.status]}</p>
      <div className="row">
        {(license.status === 'none' || license.status === 'expired') && (
          <Button busy={sending} onClick={apply}>
            {license.status === 'none' ? 'Solicitar licença' : 'Solicitar renovação'}
          </Button>
        )}
        <Button variant="secondary" disabled={sending} onClick={refresh}>
          Atualizar situação
        </Button>
        <a href={contact}>Falar com Pedro por e-mail</a>
      </div>
      <Statement client={client} license={license} />
    </section>
  )
}
