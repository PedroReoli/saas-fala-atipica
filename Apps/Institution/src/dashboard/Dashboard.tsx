import { Overview } from './Overview'
import { useState, useEffect } from 'react'
import { z } from 'zod'
import { Button, Field, Notice } from '../../../shared/web'
import { message, type Client, type Organization } from '../client'

const report = z.strictObject({
  month: z.string(),
  suppressed: z.boolean(),
  population: z.string().nullable(),
  participation: z.string().nullable(),
})
type Props = { client: Client; org: Organization; open: (section: 'Equipe' | 'Grupos') => void }

export function Dashboard({ client, org, open }: Props) {
  const now = new Date()
  const months = Array.from({ length: 12 }, (_, i) =>
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i - 1, 1)).toISOString().slice(0, 7),
  )
  const [month, setMonth] = useState(months[0])
  const [reload, update] = useState(0)
  const [data, setData] = useState<z.infer<typeof report>>()
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    setData(undefined)
    setError('')
    client
      .request('/organizations/' + org.id + '/collective?month=' + month)
      .then((response) => {
        if (!active) return
        const result = report.parse(response)
        if (result.month !== month) throw Error()
        setData(result)
      })
      .catch((e) => {
        if (active) setError(message(e))
      })
    return () => {
      active = false
    }
  }, [month, client, org.id, reload])
  return (
    <div className="columns">
      <section className="panel stack">
        <h2>Participação no Kids</h2>
        <Field label="Mês encerrado (UTC)">
          <select
            value={month}
            onChange={(e) => {
              setData(undefined)
              setMonth(e.target.value)
            }}
          >
            {months.map((value) => (
              <option key={value} value={value}>
                {new Date(value + '-01T00:00:00Z').toLocaleString('pt-BR', {
                  month: 'long',
                  year: 'numeric',
                  timeZone: 'UTC',
                })}
              </option>
            ))}
          </select>
        </Field>
        {error ? (
          <Notice state="error">{error}</Notice>
        ) : !data ? (
          <Notice state="loading" />
        ) : data.suppressed ? (
          <Notice state="info">
            Indicadores protegidos. O relatório exige autorização e uma população suficiente para preservar a
            privacidade.
          </Notice>
        ) : (
          <>
            <span>Crianças com matrícula autorizada</span>
            <h3>{data.population}</h3>
            <span>Com ao menos uma rodada no período da matrícula</span>
            <h3>{data.participation}</h3>
          </>
        )}
        <Button variant="secondary" onClick={() => update((n) => n + 1)}>
          Consultar novamente
        </Button>
      </section>
      <div className="stack">
        <section className="panel stack">
          <h2>{org.role === 'pro' ? 'Consultar a instituição' : 'Organizar a participação'}</h2>
          <p>
            {
              {
                owner:
                  'Confira quem faz parte da equipe e quem pode criar turmas. Depois, escolha o grupo para convidar cada família.',
                manager:
                  'Escolha um grupo ou crie uma turma. Gere um código para cada responsável e envie apenas à pessoa convidada.',
                pro: 'Consulte a equipe e os grupos em atividade. Peça à coordenação para criar uma turma ou convidar uma família.',
              }[org.role]
            }
          </p>
          <div className="row">
            <Button onClick={() => open('Grupos')}>
              {org.role === 'pro' ? 'Consultar grupos' : 'Gerenciar grupos e turmas'}
            </Button>
            <Button variant="secondary" onClick={() => open('Equipe')}>
              Consultar equipe
            </Button>
          </div>
        </section>
        {org.role !== 'pro' && <Overview key={org.id} client={client} org={org} />}
        <aside className="panel stack">
          <h2>Como ler o relatório</h2>
          <p>
            O painel considera as matrículas autorizadas em toda a instituição. Conta cada criança uma vez e usa as
            rodadas recebidas pelo Kids no período.
          </p>
          <p>
            As faixas descrevem participação. Para reduzir o risco de identificação, o resultado do mês fica fixo
            após a primeira consulta habilitada. Filtros por turma, prontuários e exportações ficam indisponíveis.
          </p>
          <span className="muted">Desenvolvimento com dados fictícios. Política em avaliação.</span>
        </aside>
      </div>
    </div>
  )
}
