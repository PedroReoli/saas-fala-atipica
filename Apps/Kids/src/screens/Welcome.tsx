import { Text, View } from 'react-native'
import { Action } from '../ui'
import { Map, Medal, HandHeart } from 'lucide-react-native'

const steps = [
  { Icon: Map, title:'Vamos explorar?', hint:'Escolha uma figura para brincar ou toque no mapa para ouvir uma história.' },
  { Icon: Medal, title:'Uma folha para você', hint:'Termine uma brincadeira nova. Veja a medalha no seu álbum e escolha uma moldura.' },
  { Icon: HandHeart, title:'No seu tempo', hint:'Pode parar e pedir ajuda. Se algo não funcionar, chame um adulto para contar no Tutors.' },
]

export function Welcome({step,go}:{step:number;go:(step:number)=>void}) {
  if (!steps[step]) return <Action variant="secondary" label="Ver como brincar" onPress={() => go(0)} />
  const { Icon,title,hint } = steps[step]
  return <View style={{backgroundColor:'#edf7ff',borderRadius:20,padding:14,gap:8}}>
    <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
      <Icon color="#054776" size={28}/>
      <Text style={{fontSize:19,color:'#054776',fontWeight:'700',flexShrink:1}}>{title}</Text>
    </View>
    <Text accessibilityLiveRegion="polite" style={{fontSize:17,color:'#183a54'}}>{hint}</Text>
    <Action label={step === steps.length - 1 ? 'Vamos lá' : 'Continuar o guia'} onPress={() => go(step + 1)} />
    {step < steps.length - 1 && <Action label="Já sei brincar" variant="secondary" onPress={() => go(steps.length)} />}
  </View>
}
