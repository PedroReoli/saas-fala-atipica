import { PictureTile } from './PictureTile'
import { useState } from 'react'
import { Image, Text, View } from 'react-native'
import { pictograms } from '../assets/pictograms'
import { Action } from '../ui'
import { pictureName, type Page, type Picture } from './custom'

export function PicturePicker({ pages, change }: { pages: Page[]; change: (pages: Page[]) => void }) {
  const [selected, select] = useState<string>()
  function assign(picture?: Picture) {
    change(pages.map(row => row.text === selected ? { ...row, picture } : row))
    select(undefined)
  }
  const unique = pages.filter((row, i) => pages.findIndex(item => item.text === row.text) === i)
  return <View style={{gap: 8}}>
    {unique.map(({ text, picture }) => (
      <View key={text} style={{gap: 8}}>
        <Action variant="secondary" label={text + ' · ' + (picture ? pictureName(picture) : 'Escolher figura')}
          icon={picture && <Image source={pictograms[picture]} style={{width: 44, height: 44}} />}
          onPress={() => select(selected === text ? undefined : text)} />
        {selected === text && <>
          <Text>Escolha uma figura para esta mensagem. Linhas iguais usam a mesma figura.</Text>
          <Action variant="secondary" label="Sem figura personalizada" onPress={() => assign()} />
          <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 6}}>
            {(Object.keys(pictograms) as Picture[]).sort().map(key => (
              <PictureTile key={key} picture={key} selected={picture === key} choose={() => assign(key)} />
            ))}
          </View>
          <Action variant="secondary" label="Fechar figuras" onPress={() => select(undefined)} />
        </>}
      </View>
    ))}
  </View>
}
