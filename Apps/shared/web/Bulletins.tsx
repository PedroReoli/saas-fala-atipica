import { useState } from 'react'
import { Button, Dialog, Notice } from './index'
import type { transport } from './http'

export const topics = {
  maintenance: 'Há manutenção programada. Salve seu trabalho antes de sair.',
  update: 'Há uma atualização disponível. Confira a versão com a equipe de suporte.',
  privacy: 'Revise seus acessos e os dados compartilhados com a equipe.',
  support: 'Precisa de ajuda? Consulte o canal de suporte do seu serviço.',
}
type Item = {revision:number; topic:keyof typeof topics; expires:number; read:boolean}

export function Bulletins({client}:{client:ReturnType<typeof transport>}) {
  const [open, show] = useState(false)
  const [items,setItems] = useState<Item[]>([])
  const [busy,wait] = useState(false)
  const [failed,fail] = useState(false)
  async function load(revision?:number) {
    show(true); wait(true); fail(false)
    try {
      if(revision) await client.request('/notifications','POST',{revision})
      const page=await client.request<{items:Item[]}>('/notifications')
      if(!Array.isArray(page.items)||!page.items.every(i=>Number.isSafeInteger(i.revision)&&Object.hasOwn(topics,i.topic)&&Number.isSafeInteger(i.expires)&&typeof i.read==='boolean')) throw Error()
      setItems(page.items)
    } catch { fail(true) } finally { wait(false) }
  }
  return <>
    <Button variant="secondary" disabled={busy} onClick={()=>void load()}>Avisos</Button>
    <Dialog open={open} title="Avisos internos" onClose={()=>show(false)}>
      {busy?<Notice state="loading"/>:failed?<Notice state="error" onRetry={()=>void load()}/>:
        !items.length?<Notice state="empty">Nenhum aviso vigente.</Notice>:items.map(i=>
          <article key={i.revision}>
            <p>{topics[i.topic]}</p>
            <p>Até {new Date(i.expires).toLocaleDateString('pt-BR')}</p>
            {i.read?'Lido':<Button onClick={()=>void load(i.revision)}>Marcar como lido</Button>}
          </article>)}
    </Dialog>
  </>
}
