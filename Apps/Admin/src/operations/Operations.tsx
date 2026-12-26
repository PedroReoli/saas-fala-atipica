import { useEffect, useState } from 'react'
import { z } from 'zod'
import { money, type Request } from '../model'

const count = z.int().nonnegative()
const schema = z.strictObject({
  retention: z.strictObject({ initial: count, lost: count }).nullable(),
  applicants: count,
  approved: count,
  freePros: count,
  openCases: count,
  activePros: count,
  pendingPros: count,
  renewing: count,
  monthlyCents: count,
  overdueCents: count,
  paidMonthCents: count,
  privacyWaiting: count,
  loginFailures: count,
  count,
  serverErrors: count,
  limited: count,
  p95Ms: count.nullable(),
})

export function Operations({ request }: { request: Request }) {
  const [data, setData] = useState<z.infer<typeof schema>>()
  const [error, setError] = useState('')
  const [reload, update] = useState(0)
  const [live,setLive]=useState(true)
  const [timestamp,stamp]=useState('')
  useEffect(() => {
    let active=true, pending=false
    async function read() {
      if (pending || document.hidden) return
      pending=true
      try {
        const value=await request('operations',schema)
        if(active){
          setData(value)
          stamp(new Date().toLocaleTimeString('pt-BR'))
          setError('')
        }
      } catch(e) { if(active)setError((e as Error).message) }
      finally { pending=false }
    }
    void read()
    const timer=live?window.setInterval(read,15000):undefined
    if(live) document.addEventListener('visibilitychange',read)
    return ()=>{
      active=false
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange',read)
    }
  },[request,reload,live])
  return (
    <section className="card">
      <div className="actions">
        <h2>Operação e contratos</h2>
        <button
          className="light"
          onClick={() => {
            setData(undefined)
            setError('')
            update((n) => n + 1)
          }}
        >
          Atualizar indicadores
        </button>
      </div>
      <div className="pulse" data-paused={!live || !!error}>
        {error?'Sem atualização':live?'Atualização a cada 15 s':'Atualização pausada'} {timestamp && '· Última leitura '+timestamp}
        <button className="light" aria-pressed={live} onClick={()=>setLive(!live)}>{live?'Pausar atualização':'Retomar atualização'}</button>
      </div>
      {error ? (
        <p role="alert">{error}</p>
      ) : !data ? (
        <p role="status">Consultando indicadores…</p>
      ) : (
        <>
          <p>
            Projeção de contratos vigentes de profissionais e instituições. A receita realizada depende da
            baixa manual das faturas.
          </p>
          <div className="stats">
            <article>
              Mensalidades (MRR)<strong>{money(data.monthlyCents)}</strong>
              <small>Projeção anual de {money(data.monthlyCents * 12)}</small>
            </article>
            <article>
              Profissionais ativos<strong>{data.activePros}</strong>
              <small>{data.pendingPros} aguardando análise</small>
            </article>
            <article>
              Vencem em até 30 dias<strong>{data.renewing}</strong>
              <small>Contratos para revisar</small>
            </article>
            <article>
              Faturas PRO em atraso<strong>{money(data.overdueCents)}</strong>
            </article>
            <article>
              Recebido de PRO no mês<strong>{money(data.paidMonthCents)}</strong>
              <small>Baixas registradas em UTC</small>
            </article>
            <article>
              Privacidade<strong>{data.privacyWaiting}</strong>
              <small>Pedidos em aberto há 7 dias ou mais</small>
            </article>
          </div>
          <h3>Pedidos e atendimento</h3>
          <div className="stats">
            <article>
              Conversão em licença
              <strong>
                {data.applicants ? Math.round((100 * data.approved) / data.applicants) + '%' : 'Sem pedidos'}
              </strong>
              <small>
                {data.approved} de {data.applicants} profissionais com pedido já tiveram aprovação
              </small>
            </article>
            <article>
              Licenças PRO sem mensalidade<strong>{data.freePros}</strong>
              <small>Incluídas nos profissionais ativos</small>
            </article>
            <article>
              Suporte em aberto<strong>{data.openCases}</strong>
              <small>Recebidos ou em análise</small>
            </article>
          </div>
          <h3>Perda de licenças PRO no mês</h3>
          {data.retention && data.retention.initial>0 && (
            <p>Retenção · <strong>{((1-data.retention.lost/data.retention.initial)*100).toLocaleString('pt-BR',{maximumFractionDigits:1})}%</strong> da base inicial</p>
          )}
          {!data.retention ? (
            <p>O acompanhamento começa no primeiro mês completo de histórico.</p>
          ) : data.retention.initial === 0 ? (
            <p>Não havia licenças vigentes na abertura do mês.</p>
          ) : (
            <p>
              <strong>
                {((100 * data.retention.lost) / data.retention.initial).toLocaleString('pt-BR', {
                  maximumFractionDigits: 1,
                })}
                %
              </strong>
              {' · '}
              {data.retention.lost} de {data.retention.initial} licenças vigentes no início do mês UTC estão
              sem vigência agora. Inclui gratuidades. Reativações reduzem a perda.
            </p>
          )}
          <h3>Saúde da API</h3>
          <p>
            Últimas {data.count} respostas neste processo, até mil. As consultas de saúde ficam fora da
            amostra.
          </p>
          <div className="stats">
            <article>
              Latência p95<strong>{data.p95Ms === null ? 'Sem amostra' : data.p95Ms + ' ms'}</strong>
            </article>
            <article>
              Erros do servidor<strong>{data.serverErrors}</strong>
              <small>{data.limited} respostas por excesso de requisições</small>
            </article>
            <article>
              Entradas recusadas<strong>{data.loginFailures}</strong>
              <small>Últimas 24 horas na auditoria</small>
            </article>
          </div>
        </>
      )}
    </section>
  )
}
