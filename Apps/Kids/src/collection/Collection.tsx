import { useState } from 'react'
import { Text, View, StyleSheet } from 'react-native'
import { Medal, Leaf, CircleDashed } from 'lucide-react-native'
import { Action, Header, Screen } from '../ui'
import { Portrait } from '../avatar/Portrait'
import type { Look } from '../avatar/model'
import { balance, frames } from './rules'
import { stamps, type useCollection } from './useCollection'

type Props = { book: ReturnType<typeof useCollection>; look: Look; calm: boolean; back: () => void }
export function Collection({ book, look, calm, back }: Props) {
  const [shop, enter] = useState(false)
  const [preview, tryOn] = useState(book.album.wearing)
  const { album, select } = book
  const leaves = balance(album)
  const price = preview === null || album.owned.includes(preview) ? 0 : frames[preview].price
  return (
    <Screen>
      <Header title={shop ? 'Loja de molduras' : 'Meu álbum'} onBack={shop ? () => enter(false) : back} />
      <View style={[s.wallet, calm && s.quiet]}>
        <Leaf color="#006052" />
        <Text style={s.label} accessibilityLiveRegion="polite">{leaves} {leaves === 1 ? 'folha' : 'folhas'} para trocar</Text>
      </View>
      {!!book.message && <Text accessibilityLiveRegion="polite">{book.message}</Text>}
      {!book.native && <Text style={s.info}>Na web, o álbum vale até sair ou recarregar.</Text>}
      {shop ? (
        <>
          <View style={{ alignItems: 'center' }}>
            <Portrait size={145} look={look} calm={calm} frame={preview} />
          </View>
          <Text style={s.info}>Experimente uma moldura. Use só as folhas das brincadeiras.</Text>
          <View style={s.grid}>
            {frames.map((item, i) => (
              <View key={item.name} style={{ width: '48%' }}>
                <Action variant={preview === i ? 'primary' : 'secondary'} onPress={() => tryOn(i)}
                  label={item.name + (album.wearing === i ? ' ✓' : '')} />
                <Text style={s.info}>{album.owned.includes(i) ? 'Minha' : item.price + (item.price === 1 ? ' folha' : ' folhas')}</Text>
              </View>
            ))}
          </View>
          {preview !== null && <Action disabled={price > leaves || preview === album.wearing}
            label={price > leaves ? 'Precisa de mais folhas' : preview === album.wearing ? 'Em uso' :
              price ? 'Trocar por ' + price + (price === 1 ? ' folha' : ' folhas') : 'Usar moldura'}
            onPress={() => select(preview)} />}
          <Action variant="secondary" label="Sem moldura" onPress={() => { tryOn(null); select(null) }} />
        </>
      ) : (
        <>
          <Action label="Loja de molduras" onPress={() => enter(true)} />
          <Text style={s.info}>Termine um jogo ou uma história para ganhar uma medalha e uma folha. Uma por aventura, no seu tempo.</Text>
          <View style={s.grid}>
            {stamps.map(({id,name}) => {
              const earned = album.stamps.includes(id)
              return <View key={id} accessible accessibilityLabel={name + (earned ? ', medalha conquistada' : ', para explorar')}
                style={[s.tile, earned && !calm && s.won]}>
                {earned ? <Medal size={36} color="#945311" /> : <CircleDashed size={36} color="#42627f" />}
                <Text style={s.label}>{name}</Text>
                <Text style={s.info}>{earned ? 'Consegui!' : 'Para explorar'}</Text>
              </View>
            })}
          </View>
        </>
      )}
    </Screen>
  )
}
const s = StyleSheet.create({
  wallet: { flexDirection:'row', alignItems:'center', justifyContent:'center', backgroundColor:'#d6f5e9', borderRadius:22, padding:14, gap:10 },
  grid: { flexDirection:'row', flexWrap:'wrap', justifyContent:'space-between', rowGap:12 },
  label: { color:'#054776', fontSize:18, fontWeight:'800', textAlign:'center', flexShrink:1 },
  info: { fontSize:16, lineHeight:23, color:'#32475b', textAlign:'center' },
  tile: { width:'48%', alignItems:'center', justifyContent:'center', gap:8, padding:10, borderRadius:20, backgroundColor:'#eff4fa' },
  won:{backgroundColor:'#ffefc4'},
  quiet:{backgroundColor:'#fff'},
})
