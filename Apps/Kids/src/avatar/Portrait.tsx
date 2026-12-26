import { createContext, useContext } from 'react'
import { frames } from '../collection/rules'
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg'
import { dyes, shirts, skies, tones, type Look } from './model'

import { Friend } from './Friend'

const ink = '#241c32'
const star = 'M0 -10 L3 -4 10 -3 5 2 6 9 0 6 -6 9 -5 2 -10 -3 -3 -4Z'
export const Frame = createContext<number | null>(null)
export function Portrait({ look, size, calm, frame }: { look: Look; size: number; calm: boolean; frame?: number | null }) {
  const current = useContext(Frame)
  const id = frame === undefined ? current : frame
  const edge = id === null ? null : frames[id]
  const skin = tones[look.tone]
  const hair = dyes[look.dye]
  const { accessory, eyes, mouth } = look
  const bare = look.hair === 5
  return (
    <Svg width={size} height={size} viewBox="0 0 160 160" accessible={false}>
      <Circle cx="80" cy="80" r="79" fill={calm ? skies[5] : skies[look.sky]} />
      {!calm && (
        <G fill="#fff">
          <Path d={star} transform="translate(18 54) scale(.65)" />
          <Path d={star} transform="translate(137 117) scale(.75)" />
          <Circle cx="140" cy="43" r="4" />
        </G>
      )}
      {look.hair === 3 && <Rect x="30" y="36" width="100" height="100" rx="30" fill={hair} />}
      {look.hair === 2 && [44, 116].map((x) => <Circle key={x} cx={x} cy="34" r="22" fill={hair} />)}
      {look.hair === 7 &&
        Array.from({ length: 15 }, (_, i) => (
          <Circle
            key={i}
            cx={80 + 44 * Math.cos((i * 2 * Math.PI) / 15)}
            cy={62 + 36 * Math.sin((i * 2 * Math.PI) / 15)}
            r={21}
            fill={hair}
          />
        ))}
      {!bare && <Ellipse cx="80" cy="70" rx="50" ry="51" fill={hair} />}
      <Path d="M32 142 Q39 117 80 116 Q121 117 128 142 Q80 176 32 142" fill={shirts[look.shirt]} />
      <Rect x="66" y="104" width="28" height="25" rx="12" fill={skin} />
      <Path d="M66 110 H94 V120 Q80 130 66 120Z" fill={ink} opacity=".15" />
      {look.badge < 3 && (
        <Path
          transform="translate(80 143)"
          fill="#fff5a2"
          d={
            ['M0 8 C-23 -6 -6 -14 0 -6 C6 -14 23 -6 0 8Z', star, 'M1 -10 H8 L2 -2 H7 L-5 11 -2 2 H-7Z'][
              look.badge
            ]
          }
        />
      )}
      {[34, 126].map((x) => (
        <G key={x}>
          <Circle cx={x} cy="84" r="11" fill={skin} />
          <Circle cx={x} cy="84" r="5" fill={ink} opacity=".18" />
        </G>
      ))}
      <Rect x="37" y="26" width="86" height="93" rx="40" fill={skin} />
      {!bare && (
        <Path
          fill={hair}
          d={
            [
              'M34 77 Q24 18 81 20 Q132 21 125 74 Q115 65 109 46 Q85 65 57 56 L62 50 Q46 54 34 77',
              'M32 68 Q28 22 80 22 Q134 22 129 68 Q80 39 32 68',
              'M33 78 Q24 22 80 21 Q136 22 127 78 Q116 50 80 40 Q42 53 33 78',
              'M31 92 Q20 19 80 20 Q137 19 127 92 Q120 61 96 40 Q82 59 47 62 L36 100Z',
              'M33 79 Q25 17 80 19 Q135 17 126 79 L115 58 H83 L78 48 L74 58 H44Z',
            ][look.hair === 6 ? 2 : look.hair === 7 ? 1 : look.hair === 8 ? 0 : look.hair]
          }
        />
      )}
      {look.hair === 1 &&
        [
          [41, 53],
          [52, 38],
          [71, 35],
          [91, 33],
          [109, 41],
          [119, 55],
        ].map(([x, y]) => <Circle key={x} cx={x} cy={y} r="16" fill={hair} />)}
      {look.hair === 8 && <Path fill={hair} d="M49 48Q23 28 59 24Q56 7 80 16Q94 0 122 12Q116 34 88 40Z" />}
      {look.hair === 6 &&
        [24, 136].map((x) => (
          <G key={x}>
            {[0, 1, 2, 3, 4].map((i) => (
              <Ellipse
                key={i}
                cx={x + (i % 2 ? 2 : -2)}
                cy={94 + i * 9}
                rx={9 - i * 0.65}
                ry={8}
                fill={hair}
              />
            ))}
            <Rect x={x - 7} y={125} width="14" height="5" rx="2" fill="#ffad31" />
          </G>
        ))}
      {[61, 99].map((x) => (
        <G key={x} transform={`translate(${x} 80)`}>
          <Path d="M-7 -12 Q0 -16 7 -12" fill="none" stroke={hair} strokeWidth="3" strokeLinecap="round" />
          {eyes === 1 || (eyes === 2 && x === 99) ? (
            <Path d="M-6 2 Q0 -6 6 2" fill="none" stroke={ink} strokeWidth="3.5" strokeLinecap="round" />
          ) : (
            <G>
              <Ellipse rx="5" ry="7" fill={ink} />
              <Circle cx="-1" cy="-2" r="1.7" fill="white" />
            </G>
          )}
          <Ellipse cx={x === 61 ? -6 : 6} cy="13" rx="8" ry="4" opacity=".38" fill="#fb787c" />
          {accessory === 5 &&
            [-5, 0, 5].map((dx) => (
              <Circle key={dx} cx={dx} cy={dx === 0 ? 11 : 14} r="1.5" opacity=".7" fill={ink} />
            ))}
        </G>
      ))}
      <Path
        d="M77 89 Q80 92 83 89"
        fill="none"
        stroke={ink}
        opacity=".45"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {mouth === 1 ? (
        <G>
          <Path d="M69 97 Q80 100 91 97 Q80 120 69 97" fill={ink} />
          <Path d="M75 105 Q80 101 85 105 Q80 111 75 105" fill="#ff8191" />
        </G>
      ) : (
        <Path
          d={mouth === 0 ? 'M72 99 Q80 107 88 99' : 'M75 101 H85'}
          stroke={ink}
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
      )}
      {(accessory === 1 || accessory === 6) && (
        <G fill="none" stroke="#21375e" strokeWidth="3.5">
          <Circle cx="60" cy="81" r="15" />
          <Circle cx="100" cy="81" r="15" />
          <Path d="M75 80 Q80 76 85 80 M45 78 L37 75 M115 78 L123 75" />
        </G>
      )}
      {accessory === 2 && (
        <G>
          <Path d="M26 77 C23 -4 137 -4 134 77" stroke="#21508c" strokeWidth="7" fill="none" />
          {[20, 123].map((x) => (
            <Rect
              key={x}
              x={x}
              y="68"
              width="17"
              height="31"
              rx="7"
              stroke="#21508c"
              strokeWidth="4"
              fill="#60e5d6"
            />
          ))}
        </G>
      )}
      {accessory === 3 && (
        <G transform="translate(110 40) rotate(24)">
          <Path d="M0 0 Q-24 -23 -17 8 Q-16 15 0 0 Q24 -23 17 8 Q16 15 0 0" fill="#ed386d" />
          <Circle r="6" fill="#ffcc48" />
        </G>
      )}
      {(accessory === 4 || accessory === 6) && (
        <Path
          d="M124 86 C120 67 140 70 135 88"
          stroke="#00b7ca"
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
        />
      )}
      {accessory === 7 && (
        <G>
          <Path d="M30 57 Q31 12 80 12 Q129 13 130 57Z" fill="#1461ba" />
          <Path d="M31 52 Q77 42 130 52 Q153 65 112 62 L34 59Z" fill="#f79331" />
          <Path transform="translate(80 32)" d={star} fill="#fff0ac" />
        </G>
      )}
      {accessory === 8 && (
        <Path d="M33 61Q80 40 127 61" fill="none" stroke="#e44167" strokeWidth="9" strokeLinecap="round" />
      )}
      {look.friend > 0 && (
        <G transform="translate(128 130) scale(.55)">
          <Friend look={look} />
        </G>
      )}
      {edge && <Circle cx="80" cy="80" r="77" fill="none" stroke={edge.color} strokeWidth="5" strokeLinecap="round" strokeDasharray={calm ? undefined : edge.dash} />}
    </Svg>
  )
}
