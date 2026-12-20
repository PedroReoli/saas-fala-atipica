import { StyleSheet } from 'react-native'
import { COLORS } from '../constants/colors'

const ink = COLORS.BACKGROUND_BLUE
const paper = COLORS.TEXT_WHITE
const radius = 12
const gap = 16
const text = 16

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.BACKGROUND_WHITE },
  fill: { flex: 1 },
  content: {
    flexGrow: 1, alignSelf: 'center', width: '100%', maxWidth: 680,
    paddingHorizontal: 18, paddingVertical: 24, gap,
  },
  heading: { gap: 8, alignItems: 'flex-start', paddingBottom: 8 },
  back: { alignSelf: 'flex-start', maxWidth: '100%', marginBottom: 8 },
  accent: { width: 36, height: 5, backgroundColor: COLORS.YELLOW, borderRadius: 8 },
  title: { color: ink, fontWeight: '800', fontSize: 28 },
  subtitle: { color: COLORS.TEXT_BLACK, fontSize: text },
  action: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    minHeight: 50, paddingHorizontal: gap, paddingVertical: 12,
    backgroundColor: ink, borderRadius: radius, borderWidth: 2, borderColor: ink,
  },
  secondary: { backgroundColor: paper },
  pressed: { borderColor: COLORS.YELLOW },
  disabled: { backgroundColor: '#DFE7EF', borderColor: '#DFE7EF' },
  actionText: { color: paper, fontSize: 17, fontWeight: '700', flexShrink: 1, textAlign: 'center' },
  dark: { color: ink },
  field: { gap: 6 },
  label: { color: ink, fontWeight: '700', fontSize: text },
  input: {
    minHeight: 50, paddingHorizontal: gap, paddingVertical: 12, borderRadius: radius,
    backgroundColor: paper, color: COLORS.TEXT_BLACK, fontSize: text, borderWidth: 2, borderColor: '#667F94',
  },
  invalid: { borderColor: COLORS.RED },
  focus: { borderColor: COLORS.BLUE, outlineWidth: 2, outlineColor: ink, outlineOffset: 2, outlineStyle: 'solid' },
  status: { backgroundColor: paper, borderRadius: radius, gap: gap, padding: gap },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  message: { color: COLORS.TEXT_BLACK, flexShrink: 1, fontSize: text },
})
