import { useEffect, useState } from 'react'
import { z } from 'zod'
import type { Request } from '../model'
import { topics } from '../../../shared/web/Bulletins'

const audience = {pro:'Profissionais',tutor:'Responsáveis',manager:'Gestores'}
const apps = ['pro','kids','tutors','institution'] as const
const page=z.object({
  targets:z.array(z.object({client:z.enum(apps),release:z.string()})),
  versions:z.array(z.object({client:z.enum(apps).nullable(),release:z.string().nullable(),total:z.int()})),
  notices:z.array(z.object({revision:z.int(),audience:z.enum(['pro','tutor','manager']),topic:z.enum(['maintenance','update','privacy','support']),expires:z.int()})),
  truncated:z.boolean(),
})
type Props={request:Request; busy:boolean; change:(action:{kind:string;[key:string]:unknown},question:string)=>Promise<void>}
export function Releases({request,busy,change}:Props){
  const [data,setData]=useState<z.infer<typeof page>>()
  const [error,fail]=useState('')
  useEffect(()=>{
    let active=true
    request('releases',page).then(value=>{if(active)setData(value)}).catch(e=>{if(active)fail(e.message)})
    return ()=>{active=false}
  },[request])
  if(error)return <p role="alert">{error}</p>
  if(!data)return <p role="status">Conferindo versões…</p>
  return <>
    <details className="card">
      <summary>Versões e atualizações</summary>
      <p>Versões declaradas no login das sessões ativas. A referência serve para orientar o suporte. Nenhum aplicativo é instalado ou bloqueado aqui.</p>
      <div className="stats">{apps.map(app=>{
        const target=data.targets.find(t=>t.client===app)?.release
        const sessions=data.versions.filter(v=>v.client===app)
        return <article key={app}>{app.toUpperCase()}<strong>{target?'v'+target:'Sem meta'}</strong>
          {!sessions.length?'Sem sessões':sessions.map(v=><div key={v.release}>
            v{v.release} · {v.total} {target && target!==v.release?'· conferir versão':''}
          </div>)}
        </article>
      })}</div>
      {data.truncated && <p>Exibindo as 100 combinações mais frequentes.</p>}
      <p>Sem versão declarada · {data.versions.find(v=>v.client===null)?.total??0}</p>
      <form onSubmit={e=>{
        e.preventDefault()
        const f=new FormData(e.currentTarget)
        void change({kind:'target',client:f.get('client'),release:f.get('release')||null},'Alterar a versão de referência? Um valor vazio remove a referência.')
      }}>
        <label>Aplicativo<select name="client">{apps.map(a=><option key={a}>{a}</option>)}</select></label>
        <label>Versão recomendada<input name="release" placeholder="1.2.0" maxLength={23} pattern="[0-9]+[.][0-9]+[.][0-9]+"/></label>
        <button disabled={busy}>Salvar referência</button>
      </form>
    </details>
    <details className="card">
      <summary>Avisos internos · {data.notices.length} em exibição</summary>
      <p>O aviso aparece na caixa de entrada do perfil escolhido em todas as organizações. Use apenas para comunicações gerais.</p>
      <form onSubmit={e=>{
        e.preventDefault()
        const f=new FormData(e.currentTarget)
        void change({kind:'announce',topic:f.get('topic'),audience:f.get('audience'),days:Number(f.get('days'))},'Disponibilizar este aviso para todo o perfil selecionado?')
      }}>
        <label>Destinatários<select name="audience">{Object.entries(audience).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
        <label>Texto do aviso<select name="topic">{Object.entries(topics).map(([id,text])=><option key={id} value={id}>{text}</option>)}</select></label>
        <label>Dias de exibição<input type="number" name="days" required min={1} max={30} defaultValue={7}/></label>
        <button disabled={busy}>Publicar aviso interno</button>
      </form>
      {data.notices.map(n=><article key={n.revision} className="policy-line">
        <strong>{audience[n.audience]} · até {new Date(n.expires).toLocaleString('pt-BR')}</strong>
        <p>{topics[n.topic]}</p>
        <button className="light" disabled={busy} onClick={()=>void change({kind:'withdraw',revision:n.revision},'Encerrar a exibição deste aviso?')}>Retirar aviso</button>
      </article>)}
    </details>
  </>
}
