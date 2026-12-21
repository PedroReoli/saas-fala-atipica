import { Image } from 'react-native'
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg'
import type { Picture } from './rules'

const photos = {
  bola: require('../../assets/images/palavras/bola.png'),
  gato: require('../../assets/images/palavras/gato.png'),
  uva: require('../../assets/images/palavras/uva.png'),
  cavalo: require('../../assets/images/palavras/cavalo.png'),
  banana: require('../../assets/images/palavras/banana.png'),
  pato: require('../../assets/images/palavras/pato.png'),
  elefante: require('../../assets/images/palavras/elefante.png'),
  macaco: require('../../assets/images/palavras/macaco.png'),
  sapo: require('../../assets/images/palavras/sapo.png'),
  coelho: require('../../assets/images/palavras/coelho.png'),
  casa: require('../../assets/images/palavras/casa.png'),
  ovo: require('../../assets/images/palavras/ovo.png'),
  sorvete: require('../../assets/images/palavras/sorvete.png'),
  mesa: require('../../assets/images/palavras/mesa.png'),
  sofá: require('../../assets/images/palavras/sofa.png'),
  cama: require('../../assets/images/palavras/cama.png'),
  cadeira: require('../../assets/images/igual-diferente/cadeira_direita.png'),
  flor: require('../../assets/images/igual-diferente/flor.png'),
  bolo: require('../../assets/images/igual-diferente/bolo_chocolate.png'),
  pássaro: require('../../assets/images/adivinha/passaro.png'),
}

function drawing(name: Exclude<Picture, keyof typeof photos>) {
  switch (name) {
    case 'mola':
      return <Path fill="none" strokeWidth={6} d="M24 87 C104 78 78 54 32 64 S50 91 73 68 S58 40 31 46 S40 72 71 50 S60 21 31 27 S46 53 69 30 S54 6 27 14" />
    case 'espelho':
      return <>
        <Path fill="#FBC02D" d="M43 55h14v33a7 7 0 0 1-14 0Z" />
        <Ellipse cx={50} cy={37} rx={30} ry={33} fill="#FFB5A5" />
        <Ellipse cx={50} cy={37} rx={23} ry={26} fill="#b6eafa" />
        <Path d="M38 37l14-15M44 48l16-18" stroke="#fff" strokeWidth={6} />
      </>
    case 'asa':
      return <Path fill="#b6eafa" d="M12 68C15 13 64 48 92 9Q93 41 66 49L86 43Q80 64 50 66L71 65Q53 92 19 86Z" />
    case 'semente':
      return <>
        <Path fill="#E6BA87" d="M6 85Q42 52 94 85Z" />
        <Path fill="#AD734C" d="M30 57Q19 24 66 16Q82 62 30 57Z" />
        <Path fill="none" d="M32 56Q36 40 54 33" />
      </>
    case 'broto':
      return <>
        <Path fill="#E6BA87" d="M6 85Q42 52 94 85Z" />
        <Path d="M50 68V38" />
        <Path fill="#8FDA77" d="M50 49Q8 48 10 14Q50 15 50 49ZM50 40Q50 9 91 9Q91 43 50 40Z" />
      </>
    case 'ovo rachado':
      return <>
        <Path fill="#FFF0CD" d="M50 6C20 6 0 93 50 93S80 6 50 6Z" />
        <Path fill="none" d="M20 51l15-11 10 15 11-14 8 12 14-9" />
      </>
    case 'pintinho':
      return <>
        <Path d="M34 72v17h-8M58 76v13h8" fill="none" />
        <Path fill="#FBC02D" d="M15 40Q4 82 51 80Q87 79 76 49C97 17 53 0 38 21Q33 28 35 41Z" />
        <Path fill="#FF9667" d="M74 29l19 8-19 6Z" />
        <Circle cx={61} cy={28} r={4} fill="#054776" />
        <Path d="M31 52Q40 73 55 55" fill="none" />
      </>
    case 'massa':
      return <>
        <Path d="M53 54L80 12" strokeWidth={9} />
        <Ellipse cx={50} cy={51} rx={42} ry={11} fill="#F4D596" />
        <Path fill="#9bd8ef" d="M8 51Q50 70 92 51Q84 87 50 87Q17 87 8 51Z" />
      </>
    case 'bolo com vela':
      return <>
        <Path fill="#AC6C4C" d="M10 46h80v39H10z" />
        <Path fill="#FFF1D8" d="M10 43h80v17q-10 12-20 0-10 12-20 0-10 12-20 0-10 12-20 0Z" />
        <Path fill="#FF9898" d="M45 23h10v20H45Z" />
        <Path fill="#FBC02D" d="M50 3Q35 19 50 23Q64 22 50 3Z" />
      </>
    case 'fatia de bolo':
      return <>
        <Path fill="#AD734C" d="M9 48L89 36V76L9 88Z" />
        <Path fill="#FFF1D8" d="M9 48L63 15Q85 20 89 36L89 46L9 58Z" />
        <Path d="M10 70L87 58" stroke="#FFF1D8" />
      </>
    case 'ninho':
      return <>
        <Ellipse cx={50} cy={52} rx={43} ry={15} fill="#A06841" />
        <Ellipse cx={37} cy={43} rx={12} ry={18} fill="#FDF5DF" />
        <Ellipse cx={62} cy={42} rx={13} ry={20} fill="#FDF5DF" />
        <Path fill="#EDB269" d="M7 50Q42 67 93 50Q85 87 50 87T7 50Z" />
        <Path d="M21 57L62 83M43 83L77 59" />
      </>
  }
}

export function Figure({ name, size = 68 }: { name: Picture; size?: number }) {
  if (name in photos) return <Image accessible={false} resizeMode="contain"
    source={photos[name as keyof typeof photos]} style={{ width: size, height: size }} />
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessible={false}>
      <G stroke="#054776" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round">
        {drawing(name as Exclude<Picture, keyof typeof photos>)}
      </G>
    </Svg>
  )
}
