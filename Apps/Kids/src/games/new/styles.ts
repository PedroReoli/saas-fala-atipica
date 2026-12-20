import { StyleSheet } from 'react-native'
import { COLORS } from '../../constants/colors'

export const ink = COLORS.BACKGROUND_BLUE
export const styles = StyleSheet.create({
  panel: { gap: 14 },
  instruction: { color: ink, fontSize: 21, fontWeight: '700', textAlign: 'center' },
  message: { fontSize: 18, color: COLORS.TEXT_BLACK, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  tile: {
    justifyContent: 'center', alignItems: 'center', minHeight: 120, width: '47%',
    borderColor: ink, borderWidth: 2, borderRadius: 20, backgroundColor: COLORS.TEXT_WHITE,
    padding: 8, gap: 4,
  },
  compact: { width: '30%' },
  face: { maxWidth: '100%', width: 66, height: 66 },
  number: { color: ink, fontWeight: '800', fontSize: 22, textAlign: 'center' },
  foundMark: { position: 'absolute', top: 4, right: 4, borderRadius: 14, backgroundColor: COLORS.TEXT_WHITE },
  found: { backgroundColor: '#E2F6DF', borderColor: COLORS.GREEN },
  hint: { backgroundColor: '#FFF3CA', borderStyle: 'dashed' },
  active: { outlineColor: ink, outlineOffset: 2, outlineStyle: 'solid', outlineWidth: 3 },
  scene: { width: 216, maxWidth: '100%', height: 216, alignSelf: 'center', borderRadius: 24 },
  sentence: {
    borderRadius: 18, backgroundColor: COLORS.TEXT_WHITE, padding: 14, minHeight: 60,
    justifyContent: 'center', borderBottomColor: COLORS.YELLOW, borderBottomWidth: 4,
  },
  block: { maxWidth: '100%', minWidth: 84 },
})
