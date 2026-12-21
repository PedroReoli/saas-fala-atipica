import { Circle, Ellipse, G, Path } from 'react-native-svg'
import type { Look } from './model'
export function Friend({ look }: { look: Look }) {
  const fur = ['#f5b451', '#b899fb', '#5dd0dc', '#fd9176'][look.fur]
  const ink = '#342241'
  if (!look.friend) return null
  return (
    <G>
      {[-1, 1].map((side) => (
        <G key={side} transform={`scale(${side} 1)`}>
          {look.friend === 2 ? (
            <G>
              <Ellipse cx="18" cy="-23" rx="11" ry="26" fill={fur} />
              <Ellipse cx="18" cy="-26" rx="5" ry="17" fill="#fff0ea" />
            </G>
          ) : look.friend === 3 ? (
            <G>
              <Circle cx="25" cy="-12" r="14" fill={fur} />
              <Circle cx="25" cy="-12" r="8" fill="#fff0ea" />
            </G>
          ) : (
            <G>
              <Path d="M7 -14L34 -34L33 5Z" fill={fur} />
              <Path d="M15 -12L30 -25L29 0Z" fill="#fff0ea" />
            </G>
          )}
        </G>
      ))}
      <Ellipse cy="9" rx="35" ry="29" fill={fur} />
      {look.friend === 4 && <Path d="M-35 7Q-9 4 0 18Q11 4 35 7Q32 38 0 38Q-32 38 -35 7" fill="white" />}
      {[-1, 1].map((side) => (
        <G key={side} transform={`scale(${side} 1)`}>
          <Circle cx="13" cy="6" r="4" fill={ink} />
          <Circle cx="12" cy="5" r="1.5" fill="white" />
          <Ellipse cx="19" cy="14" rx="5" ry="3" fill="#ed7178" />
          {look.friend === 1 && <Path d="M23 9L40 5M24 14L41 15" stroke={ink} strokeWidth="2" />}
          <Path d="M0 16Q3 23 9 18" stroke={ink} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </G>
      ))}
      <Path d="M-5 12Q0 10 5 12L0 18Z" fill={ink} />
    </G>
  )
}
