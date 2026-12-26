import { useState } from 'react'
import { z } from 'zod'
import type { Request } from '../model'

const nullable=z.string().nullable()
const history=z.object({items:z.array(z.object({
  revision:z.int(), actor:z.string(), recorded:z.iso.datetime(), operation:z.string(),
  target:nullable, previous:nullable, current:nullable,
}))})
const labels:Record<string,string>={
  schedule:'Agendar manutenção',cancel:'Cancelar manutenção',switch:'Recurso por licença',
  retention:'Retenção em dias',purge:'Expurgo',revoke:'Revogação',inspect:'Verificação',
  redact:'Pseudonimização',target:'Versão recomendada',announce:'Enviar aviso',
  withdraw:'Retirar aviso',incident:'Abrir incidente',resolve:'Resolver incidente',
}

export function ChangeLog({request}:{request:Request}){
  const [rows,setRows]=useState<z.infer<typeof history>['items']>()
  const [busy,wait]=useState(false)
  const [error,fail]=useState('')
  async function load(before?:number){
    wait(true);fail('')
    try {
      const result=await request('changes'+(before?'?before='+before:''),history)
      setRows(result.items)
    } catch(e){fail((e as Error).message)} finally {wait(false)}
  }
  return <details className="card" onToggle={e=>{if(e.currentTarget.open && !rows && !busy)void load()}}>
    <summary>Histórico de configurações</summary>
    <p>Ações da central a partir da versão 040 do banco. Horário local e identificador do administrador.</p>
    {error && <p role="alert">{error}</p>}
    <button className="light" disabled={busy} onClick={()=>void load()}>Mais recentes</button>
    {busy?<p role="status">Carregando histórico…</p>:rows?.length===0?<p>Nenhuma revisão neste intervalo.</p>:
      rows?.map(r=><article key={r.revision} className="policy-line">
        <strong>#{r.revision} · {labels[r.operation]??r.operation} {r.target}</strong>
        {(r.previous!==null||r.current!==null)&&<div>{r.previous??'Sem valor'} → {r.current??'Sem valor'}</div>}
        <small>{new Date(r.recorded).toLocaleString('pt-BR')} · {r.actor}</small>
      </article>)}
    {rows?.length===25 && <button className="light" disabled={busy} onClick={()=>void load(rows.at(-1)?.revision)}>Mais antigas</button>}
  </details>
}
