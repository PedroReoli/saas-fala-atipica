import { useEffect, useRef, useState } from 'react'
import { Text, View, Pressable } from 'react-native'
import { randomUUID } from 'expo-crypto'
import { z } from 'zod'
import { Action } from '../ui'
import type { Session } from './types'
import { request } from './api'

const themes = {
  navigation:'Navegação', performance:'Velocidade', content:'Conteúdo',
  accessibility:'Acessibilidade', other:'Experiência geral',
}
const labels = {new:'Recebida', reviewing:'Em análise', resolved:'Resolvida'}
const states = {
  none:'Não há convites para esta conta.', invited:'Aceitar o convite é opcional. Você pode sair quando quiser.',
  active:'Sua participação está ativa.', suspended:'Sua participação está suspensa.',
  declined:'Você não está participando do piloto.',
}
const page = z.object({
  state:z.enum(['none','invited','active','suspended','declined']), revision:z.int().nonnegative(),
  items:z.array(z.object({
    id:z.int().positive(), category:z.enum(['navigation','performance','content','accessibility','other']),
    rating:z.int().min(1).max(5), status:z.enum(['new','reviewing','resolved']), created:z.iso.datetime(),
  })).max(20),
})

const steps = [
  'Em Hoje, confira a criança selecionada. Use Trocar criança para revisar os vínculos ou aceitar um convite.',
  'Em Agenda, veja as consultas e planeje atividades particulares para casa. Em Orientações, procure o que a equipe compartilhou.',
  'Acompanhe a semana em Em casa. Se recebeu um convite, avalie a experiência da família no painel do piloto.',
]
const card = {backgroundColor:'#edf7ff',padding:14,borderRadius:16,gap:10}
const ink = {color:'#133b59',fontSize:17}

export function FamilyGuide({step, go}:{step:number;go:(n:number)=>void}) {
  return !steps[step] ? <Action variant="secondary" label="Reabrir guia" onPress={()=>go(0)}/> :
    <View style={card}>
      <Text style={{...ink,fontWeight:'700'}}>Primeiros passos · {step+1} de {steps.length}</Text>
      <Text style={ink} accessibilityLiveRegion="polite">{steps[step]}</Text>
      <Action label={step===steps.length-1?'Concluir guia':'Próximo passo'} onPress={()=>go(step+1)}/>
      {step<steps.length-1 && <Action variant="secondary" label="Pular guia" onPress={()=>go(steps.length)}/>}
    </View>
}

export function Pilot({session}:{session:Session}) {
  const [data, set] = useState<z.infer<typeof page>>()
  const [open, show] = useState(false)
  const [busy, wait] = useState(false)
  const [notice, tell] = useState('')
  const [category, select] = useState<string>()
  const [rating, score] = useState<number>()
  const [leaving, confirm] = useState(false)
  const pending = useRef<{key:string;requestId:string}|undefined>(undefined)
  const ticket = useRef(0)
  useEffect(()=>{
    const id = ++ticket.current
    void request('/beta',page,session).then(value=>{
      if(ticket.current===id) set(value)
    }).catch(()=>{
      if(ticket.current===id) tell('Consulte novamente seu convite.')
    })
    return ()=>{ticket.current++}
  },[session])
  async function run(action?:'accept'|'decline'|'leave'|'feedback') {
    if(busy) return
    wait(true)
    tell('')
    confirm(false)
    const id = ++ticket.current
    try {
      let body: object|undefined = action ? {action,revision:data?.revision} : undefined
      if(action==='feedback'){
        const key = JSON.stringify([data?.revision,category,rating])
        if(pending.current?.key!==key) pending.current={key,requestId:randomUUID()}
        body = {...body,category,rating,requestId:pending.current.requestId}
      }
      const next=await request('/beta',page,session,action?'POST':'GET',body)
      if(ticket.current!==id)return
      set(next)
      if(action) {
        pending.current=undefined
        score(undefined)
        select(undefined)
      }
      if(action==='feedback') tell('Avaliação enviada. Obrigado por participar!')
    } catch {
      set(undefined)
      tell('Sem confirmação. Atualize e confira o histórico antes de tentar novamente.')
    } finally {if(ticket.current===id)wait(false)}
  }
  return <View style={{gap:8}}>
    <Action variant="secondary" disabled={busy} label={open?'Fechar painel do piloto':data?.state==='invited'?'Convite para o piloto':'Piloto e avaliações'}
      onPress={()=>{show(!open);if(!open)void run()}}/>
    {open && <View style={card}>
      {!!notice && <Text accessibilityLiveRegion="polite" style={ink}>{notice}</Text>}
      {busy && <Text accessibilityLiveRegion="polite" style={ink}>Consultando o piloto…</Text>}
      {!data && !busy && <Action label="Atualizar painel" onPress={()=>void run()}/>}
      {data && <>
        <Text style={ink}>{states[data.state]}</Text>
        {(data.state==='active'||data.state==='invited') && <Text style={ink}>A administração verá sua conta, tema e nota. Você também pode avaliar o uso do Kids. Até dez avaliações em 24 horas.</Text>}
        {data.state==='invited' && <>
          <Action disabled={busy} label="Aceitar convite do piloto" onPress={()=>void run('accept')}/>
          <Action disabled={busy} variant="secondary" label="Recusar piloto" onPress={()=>void run('decline')}/>
        </>}
        {data.state==='active' && <>
          <Text style={ink}>O que deseja avaliar?</Text>
          {Object.entries(themes).map(([id,title])=><Action key={id} disabled={busy} label={category===id?'✓ '+title:title}
            onPress={()=>select(id)} variant={category===id?'primary':'secondary'}/>)}
          <Text style={ink}>Nota de 1 (muito ruim) a 5 (excelente)</Text>
          <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>
            {[1,2,3,4,5].map(n=><Pressable key={n} disabled={busy} accessibilityRole="button" accessibilityLabel={'Nota '+n}
              accessibilityState={{selected:rating===n}} onPress={()=>score(n)} style={{minWidth:44,minHeight:48,justifyContent:'center',alignItems:'center',
                borderRadius:14,backgroundColor:rating===n?'#054776':'white'}}>
              <Text style={{...ink,color:rating===n?'white':'#054776'}}>{n}</Text>
            </Pressable>)}
          </View>
          <Action disabled={busy||!category||!rating} label="Enviar avaliação" onPress={()=>void run('feedback')}/>
          {leaving && <Text style={ink}>As avaliações já enviadas permanecem registradas.</Text>}
          <Action disabled={busy} variant="secondary" label={leaving?'Confirmar saída do piloto':'Sair do piloto'}
            onPress={()=>leaving?void run('leave'):confirm(true)}/>
          {leaving && <Action label="Continuar participando" onPress={()=>confirm(false)}/>}
        </>}
        {!!data.items.length && <Text style={ink}>Últimas avaliações</Text>}
        {data.items.map(row=><Text key={row.id} style={ink}>{new Date(row.created).toLocaleDateString('pt-BR')} · {themes[row.category]} · {row.rating}/5 · {labels[row.status]}</Text>)}
      </>}
    </View>}
  </View>
}
