import type { ImageSourcePropType } from 'react-native'
import cenaCertaData from '../../mockup-data/cena-certa.json'

const images: Record<string, ImageSourcePropType> = {
  'gato_sobre_caixa.png': require('../assets/images/cena-certa/gato_sobre_caixa.png'),
  'cachorro_embaixo_mesa.png': require('../assets/images/cena-certa/cachorro_embaixo_mesa.png'),
  'menino_ao_lado_arvore.png': require('../assets/images/cena-certa/menino_ao_lado_arvore.png'),
  'menina_empurra_carrinho.png': require('../assets/images/cena-certa/menina_empurra_carrinho.png'),
  'menino_chuta_bola.png': require('../assets/images/cena-certa/menino_chuta_bola.png'),
  'cachorro_corre_parque.png': require('../assets/images/cena-certa/cachorro_corre_parque.png'),
  'menina_pula_corda.png': require('../assets/images/cena-certa/menina_pula_corda.png'),
  'menino_da_maca_professora.png': require('../assets/images/cena-certa/menino_da_maca_professora.png'),
  'menina_mostra_desenho_mae.png': require('../assets/images/cena-certa/menina_mostra_desenho_mae.png'),
  'pai_le_livro_crianca.png': require('../assets/images/cena-certa/pai_le_livro_crianca.png'),
  'avo_entrega_presente_neto.png': require('../assets/images/cena-certa/avo_entrega_presente_neto.png'),
}

type Level = 1 | 2 | 3

export const cenaCertaService = {
  getNivel(level: Level) {
    const source = cenaCertaData.cenas[`nivel${level}`]
    const itens = source.itens.map(item => {
      const imagem = images[item.imagem]
      if (!imagem || item.dificuldade !== level) throw new Error('Cena ou nível indisponível.')
      return { ...item, imagem, dificuldade: level }
    })
    return { ...source, itens }
  },
}
