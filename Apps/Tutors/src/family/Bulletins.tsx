import { useState } from 'react'
import { Text, View } from 'react-native'
import { z } from 'zod'
import { Action } from '../ui'
import { request } from './api'
import type { Session } from './types'

const topics = {
  maintenance:'Há manutenção programada. Salve seu trabalho antes de sair.',
  update:'Há uma atualização disponível. Confira a versão com a equipe de suporte.',
  privacy:'Revise seus acessos e os dados compartilhados com a equipe.',
  support:'Precisa de ajuda? Consulte o canal de suporte do seu serviço.',
}
const page=z.object({items:z.array(z.object({topic:z.enum(['maintenance','update','privacy','support']),revision:z.int().positive(),expires:z.int(),read:z.boolean()}))})

export function Bulletins({session}:{session:Session}) {
  const [data,show]=useState<z.infer<typeof page>>()
  const [busy,wait]=useState(false)
  const [error,fail]=useState(false)
  async function load(revision?:number) {
    wait(true);fail(false)
    try{
      if(revision)await request('/notifications',z.object({read:z.literal(true)}),session,'POST',{revision})
      show(await request('/notifications',page,session))
    }catch{fail(true)}finally{wait(false)}
  }
  return <View style={{gap:10}}>
    <Action variant="secondary" label={busy?'Consultando avisos…':data?'Fechar avisos':'Avisos internos'} disabled={busy} onPress={()=>data?show(undefined):void load()}/>
    {error && <Text accessibilityRole="alert">Não foi possível confirmar. Abra os avisos novamente.</Text>}
    {data?.items.length===0 && <Text>Nenhum aviso vigente.</Text>}
    {data?.items.map(i=><View key={i.revision} style={{backgroundColor:'#eaf6ff',padding:16,borderRadius:16,gap:8}}>
      <Text style={{fontSize:17,color:'#173d59'}}>{topics[i.topic]}</Text>
      <Text>Até {new Date(i.expires).toLocaleDateString('pt-BR')}</Text>
      {i.read?<Text>Lido</Text>:<Action label="Marcar como lido" disabled={busy} onPress={()=>void load(i.revision)}/>}
    </View>)}
  </View>
}
