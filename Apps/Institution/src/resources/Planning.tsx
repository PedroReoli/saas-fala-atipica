import { useEffect, useState } from 'react'
import { z } from 'zod'
import { Button, Field, Notice } from '../../../shared/web'
import { message, type Client, type Organization } from '../client'
import './planning.css'

const n = z.int().nonnegative()
const page = z.object({
  items: z.array(z.object({ unitId:z.string(), name:z.string(), staff:n, capacity:n, minutes:n,
    revision:n, slots:n, scheduled:n, missed:n, month:z.string() })),
  templates:z.array(z.object({ kind:z.enum(['capacity','attendance']), title:z.string(), footer:z.string(), revision:n })),
})
const titles = { capacity:'Planejamento de capacidade', attendance:'Frequência mensal' }
const pct = (value:number,total:number) => total ? Math.round(value*100/total)+'%' : 'Sem base'
const now = new Date()

export function Planning({ client,org }: { client:Client; org:Organization }) {
  const endpoint = '/organizations/'+org.id+'/planning'
  const [month,setMonth] = useState(now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0'))
  const [offset,move] = useState(0)
  return <section className="panel stack planning">
    <div className="row between tools">
      <h2>Planejamento das unidades</h2>
      <Field label="Mês de referência"><input type="month" value={month} min="2000-01" max="2099-12"
        onChange={e=>{setMonth(e.target.value);move(0)}} /></Field>
    </div>
    {month ? <Month key={month+offset} {...{client,org,month,endpoint,offset,move}} /> :
      <Notice state="info">Escolha o mês que deseja consultar.</Notice>}
  </section>
}

function Month({client,org,month,endpoint,offset,move}:{
  client:Client; org:Organization; month:string; endpoint:string; offset:number; move:(value:number)=>void
}) {
  const [data,setData]=useState<z.infer<typeof page>>()
  const [kind,select]=useState<keyof typeof titles>('capacity')
  const [reload,refresh]=useState(0)
  const [error,fail]=useState('')
  const [busy,setBusy]=useState(false)
  const [notice,setNotice]=useState('')
  const template=data?.templates.find(t=>t.kind===kind)
  const owner=org.role==='owner'
  useEffect(()=>{
    let active=true
    client.request(endpoint+'?month='+month+'&offset='+offset)
      .then(raw=>{ if(active) setData(page.parse(raw)) })
      .catch(e=>{ if(active) fail(message(e)) })
    return ()=>{active=false}
  },[client,month,endpoint,offset,reload])
  async function save(body:object) {
    if(busy)return
    setBusy(true); fail('');setNotice('')
    try {
      z.object({revision:n}).parse(await client.request(endpoint,'POST',body))
      setNotice('Alteração salva.');setData(undefined);refresh(v=>v+1)
    } catch(e) { fail(message(e)) } finally {setBusy(false)}
  }
  return <>
    {error && <Notice state="error">{error} <Button onClick={()=>{fail('');setData(undefined);refresh(v=>v+1)}}>Atualizar consulta</Button></Notice>}
    {notice && <div role="status" className="tools">{notice}</div>}
    {!data ? !error && <Notice state="loading"/> : <>
      <div className="row tools">
        <Field label="Documento"><select value={kind} onChange={e=>select(e.target.value==='capacity'?'capacity':'attendance')}>
          <option value="capacity">Capacidade</option><option value="attendance">Frequência</option>
        </select></Field>
        <Button variant="secondary" disabled={!data.items.length || !!error} onClick={()=>window.print()}>Imprimir página</Button>
      </div>
      {owner && <details className="tools" key={kind}>
        <summary>Personalizar modelo deste documento</summary>
        <form className="stack" onSubmit={e=>{
          e.preventDefault(); const fields=new FormData(e.currentTarget)
          void save({kind, title:fields.get('title'),footer:fields.get('footer'), revision:template?.revision??0})
        }}>
          <Field label="Título"><input name="title" required maxLength={80} defaultValue={template?.title??titles[kind]}/></Field>
          <Field label="Rodapé institucional" hint="Não inclua dados pessoais."><input name="footer" maxLength={180} defaultValue={template?.footer}/></Field>
          <Button type="submit" busy={busy}>Salvar modelo</Button>
        </form>
      </details>}
      <div><span className="eyebrow">{org.name} · {month.split('-').reverse().join('/')} · Página {1+offset/50}</span>
        <h2>{template?.title??titles[kind]}</h2>
        <p>Totais mensais informados pela instituição. Equipe atual e horas reservadas de salas e equipamentos são calculadas pelo sistema.</p>
      </div>
      {!data.items.length && <Notice state="empty">{offset?'Fim da lista.':'Cadastre uma unidade na aba Unidades.'}</Notice>}
      <div className="unit-grid">{data.items.map(u=><article className="stack" key={u.unitId}>
        <h3>{u.name}</h3>
        {kind==='capacity' ? <>
          <div>{u.staff} de {u.capacity} vagas da equipe ocupadas</div>
          <progress aria-label={'Equipe de '+u.name} max={u.capacity} value={u.staff}/>
          <div>{(u.minutes/60).toLocaleString('pt-BR',{maximumFractionDigits:1})} h de recursos reservados</div>
          {u.revision>0 && <div><strong>{pct(u.scheduled,u.slots)} de utilização</strong><p>{u.scheduled} agendamentos para {u.slots} horários disponíveis.</p>
            {u.scheduled>u.slots && <b>Excesso de {u.scheduled-u.slots} horários</b>}</div>}
        </> : u.revision>0 && <div><strong>{pct(u.missed,u.scheduled)} de faltas</strong><p>{u.missed} faltas em {u.scheduled} agendamentos.</p></div>}
        {!u.revision && <p>Sem lançamento neste mês.</p>}
        {owner && <details className="tools">
          <summary>Editar totais do mês</summary>
          <form className="stack" onSubmit={e=>{
            e.preventDefault(); const fields = new FormData(e.currentTarget)
            void save({unitId:u.unitId,month,revision:u.revision,slots:Number(fields.get('slots')),scheduled:Number(fields.get('scheduled')),missed:Number(fields.get('missed'))})
          }}>
            {(['slots','scheduled','missed'] as const).map(k=><Field key={k} label={{slots:'Horários disponíveis',scheduled:'Agendamentos sem cancelamentos',missed:'Faltas registradas'}[k]}>
              <input required name={k} type="number" min="0" max="1000000" defaultValue={u[k]}/>
            </Field>)}
            <Button type="submit" busy={busy}>Salvar totais</Button>
          </form>
        </details>}
      </article>)}</div>
      <p>{template?.footer}</p>
      <div className="row tools">
        {offset>0 && <Button onClick={()=>move(offset-50)}>Página anterior</Button>}
        {data.items.length===50 && <Button onClick={()=>move(offset+50)}>Próxima página</Button>}
      </div>
    </>}
  </>
}
