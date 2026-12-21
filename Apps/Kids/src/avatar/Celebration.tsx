import { useEffect, useState, useRef } from 'react'
import { Animated, AccessibilityInfo } from 'react-native'
import { Portrait } from './Portrait'
import type { Look } from './model'

export function Celebration({ look, calm, size = 130 }: { look: Look; calm: boolean; size?: number }) {
  const scale = useRef(new Animated.Value(1)).current
  const [smile, setSmile] = useState(false)
  useEffect(() => {
    if (calm) return
    let active = true
    const motion = Animated.sequence([
      Animated.timing(scale, { toValue: 1.065, duration: 250, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 380, useNativeDriver: true }),
    ])
    function stop() {
      active = false
      motion.stop()
      scale.setValue(1)
      setSmile(false)
    }
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (on) => {
      if (on) stop()
    })
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((reduced) => {
        if (!active || reduced) return
        setSmile(true)
        motion.start(() => {
          if (active) setSmile(false)
        })
      })
      .catch(() => {
        if (active) stop()
      })
    return () => {
      active = false
      motion.stop()
      sub.remove()
    }
  }, [calm, scale])
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Portrait size={size} calm={calm} look={smile ? { ...look, eyes: 1, mouth: 1 } : look} />
    </Animated.View>
  )
}
