import { Image, Pressable, StyleSheet, Text } from 'react-native'
import { pictograms } from '../assets/pictograms'
import { COLORS } from '../constants/colors'
import { pictureName, type Picture } from './custom'

type Props = { picture: Picture; large?: boolean; selected: boolean; choose: () => void }

export function PictureTile({ picture, large, selected, choose }: Props) {
  const name = pictureName(picture)
  return <Pressable accessibilityRole="button" accessibilityLabel={name}
    accessibilityState={{ selected }} onPress={choose}
    style={({ pressed }) => [styles.tile, large && styles.wide, selected && styles.selected, pressed && styles.pressed]}>
    <Image source={pictograms[picture]} style={large ? styles.large : styles.normal} />
    <Text style={[styles.label, large && styles.bigText, selected && styles.light]}>{name}</Text>
  </Pressable>
}

const styles = StyleSheet.create({
  tile: { width: '47%', alignItems: 'center', justifyContent: 'center', gap: 4, padding: 8,
    backgroundColor: COLORS.TEXT_WHITE, borderWidth: 3, borderColor: COLORS.BACKGROUND_BLUE, borderRadius: 20 },
  selected: { backgroundColor: COLORS.BACKGROUND_BLUE },
  pressed: { borderColor: COLORS.YELLOW },
  wide: { width: '100%' },
  normal: { width: 52, height: 52 },
  large: { width: 76, height: 76 },
  label: { fontWeight: '700', fontSize: 18, textAlign: 'center', color: COLORS.BACKGROUND_BLUE },
  light: { color: COLORS.TEXT_WHITE },
  bigText: { fontSize: 23 },
})
