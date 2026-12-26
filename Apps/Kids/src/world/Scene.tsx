import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg'
import { View } from 'react-native'
import { Portrait } from '../avatar/Portrait'
import { Celebration } from '../avatar/Celebration'
import type { Look } from '../avatar/model'

export function Scene({
  island,
  sky,
  prop,
  look,
  calm,
  done,
}: {
  island: number
  sky: number
  prop: number
  look: Look
  calm: boolean
  done: boolean
}) {
  const night = sky === 2
  return (
    <View
      style={{
        borderRadius: 24,
        overflow: 'hidden',
        height: 190,
        justifyContent: 'flex-end',
        alignItems: 'center',
        paddingBottom: 12,
        backgroundColor: '#eef3f6',
      }}
    >
      {!calm && (
        <Svg
          width="100%"
          height={190}
          viewBox="0 0 340 190"
          preserveAspectRatio="xMidYMid slice"
          style={{ position: 'absolute', top: 0 }}
        >
          <Rect width="340" height="190" fill={['#bbecff', '#ffcdaf', '#38407c'][sky]} />
          <Circle cx="245" cy="42" r="22" fill="#ffec90" />
          {night && <Circle cx="237" cy="34" r="20" fill="#38407c" />}
          {night ? (
            [83, 131, 211, 276, 41].map((cx, i) => (
              <Circle key={cx} cx={cx} cy={15 + (i % 3) * 18} r="2" fill="#fff" />
            ))
          ) : (
            <Path d="M42 54Q39 37 55 38C57 14 95 17 99 39Q119 40 117 54Z" fill="#fff" opacity=".85" />
          )}
          {island === 1 ? (
            <G>
              <Path d="M0 95Q28 84 70 95T150 95T230 95T310 95L340 89V190H0Z" fill="#3dbcd7" />
              <Path
                d="M0 131Q70 149 187 134T340 139V190H0Z"
                fill="#ffe4ab"
                stroke="#fffee3"
                strokeWidth="7"
              />
              <Path d="M63 79H112L103 89H72Z" fill="#fa586c" />
              <Path d="M89 76V46L108 76Z" fill="#fff" />
            </G>
          ) : (
            <G>
              <Path
                d="M0 152L74 66L138 134L230 62L340 149V190H0Z"
                fill={island === 2 ? '#7465ab' : '#5fb88a'}
              />
              <Path
                d="M0 118Q76 108 170 144Q204 109 340 121V190H0Z"
                fill={island === 2 ? '#534886' : '#21856d'}
              />
              <Ellipse cx="173" cy="193" rx="157" ry="46" fill={island === 2 ? '#9383ca' : '#a6dc85'} />
            </G>
          )}
          {island === 3 && (
            <G>
              <Path d="M0 146H340" stroke="#352957" strokeWidth="5" />
              <Rect x="8" y="95" width="90" height="42" rx="8" fill="#e84658" />
              <Rect x="14" y="67" width="45" height="44" rx="7" fill="#dd3141" />
              <Rect x="22" y="73" width="29" height="24" rx="3" fill="#fff6bd" />
              <Path d="M81 96V76" stroke="#435177" strokeWidth="12" />
              {[30,75].map(x => <Circle key={x} cx={x} cy="135" r="10" fill="#352957" />)}
            </G>
          )}
          {island === 4 && (
            <G>
              <Path d="M237 156V75H311V156" stroke="#8d4c24" strokeWidth="8" fill="none" />
              <Rect x="223" y="122" width="102" height="38" rx="4" fill="#ffde77" />
              {[0,1,2,3,4].map(i => <G key={i}>
                <Rect x={223+20*i} y="60" width="20" height="31" rx="5" fill={i%2 ? '#fff':'#d33660'}/>
                <Circle cx={234+20*i} cy="115" r="10" fill={i%2 ? '#ffb536':'#bc244c'}/>
              </G>)}
            </G>
          )}
          {prop === 0 &&
            [68, 91, 249, 277].map((x, i) => (
              <G key={x} transform={`translate(${x} ${140 + (i % 2) * 12})`}>
                <Path d="M0 0V24" stroke="#1e6558" strokeWidth="3" />
                {[0, 90, 180, 270].map((a) => (
                  <Ellipse key={a} transform={`rotate(${a})`} cy="-6" rx="5" ry="6" fill="#ffd5e1" />
                ))}
                <Circle r="5" fill="#feb233" />
              </G>
            ))}
          {prop === 1 && (
            <G>
              <Path d="M89 80Q63 94 92 107T87 132" fill="none" stroke="#fff" strokeWidth="2" />
              <Path d="M89 30L69 50L89 80L109 50Z" fill="#fb5170" />
              <Path d="M89 30L69 50H89V80L109 50H89Z" fill="#ffdb65" />
            </G>
          )}
          {prop === 2 &&
            [80, 250].map((x) => (
              <G key={x} transform={`translate(${x} 90)`}>
                <Path d="M0 0Q-28 -32 -14 2Q-17 24 0 7Q19 23 14 2Q28 -32 0 0" fill="#ffbf50" />
                <Path d="M0 -4V10" stroke="#613369" strokeWidth="3" />
              </G>
            ))}
        </Svg>
      )}
      {done ? <Celebration {...{ look, calm }} size={114} /> : <Portrait {...{ look, calm }} size={114} />}
    </View>
  )
}
