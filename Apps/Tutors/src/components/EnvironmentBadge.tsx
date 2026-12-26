import { Text } from 'react-native'
import { API_BASE_URL } from '../config/api'

const stage = process.env.EXPO_PUBLIC_FALA_ENV
const local = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])[:/]/i.test(API_BASE_URL)
const label = local || stage === 'dev' || __DEV__ ? 'Testes · use dados fictícios'
  : stage === 'staging' ? 'Homologação · use dados fictícios'
  : stage === 'production' ? 'Produção' : 'Ambiente não identificado · confirme antes de usar'

export function EnvironmentBadge() {
  return <Text style={{color:'#613808',backgroundColor:'#fff0cb',padding:8,fontSize:15,
    fontWeight:'700',borderRadius:12,textAlign:'center'}}>{label}</Text>
}
