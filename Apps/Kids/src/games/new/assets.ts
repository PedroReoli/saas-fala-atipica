import type { ImageSourcePropType } from 'react-native'
import type { CardName } from './rules'

export const cards: Record<CardName, ImageSourcePropType> = {
  Bola: require('../../assets/images/palavras/bola.png'),
  Gato: require('../../assets/images/palavras/gato.png'),
  Casa: require('../../assets/images/palavras/casa.png'),
  Uva: require('../../assets/images/palavras/uva.png'),
}

export const scenes: ImageSourcePropType[] = [
  require('../../assets/images/cena-certa/menino_chuta_bola.png'),
  require('../../assets/images/cena-certa/menina_pula_corda.png'),
  require('../../assets/images/cena-certa/cachorro_corre_parque.png'),
  require('../../assets/images/cena-certa/menina_empurra_carrinho.png'),
  require('../../assets/images/cena-certa/menino_da_maca_professora.png'),
  require('../../assets/images/cena-certa/pai_le_livro_crianca.png'),
  require('../../assets/images/cena-certa/avo_entrega_presente_neto.png'),
  require('../../assets/images/cena-certa/menina_mostra_desenho_mae.png'),
]
