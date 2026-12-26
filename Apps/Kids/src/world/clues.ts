// A pista funciona por leitura compartilhada, sem áudio, rede ou relógio.
export const clues = [
  { prompt: 'Tenho bigodes e faço miau.', answer: 'Gato', options: ['Bola','Gato','Uva'] },
  { prompt: 'Sou redonda. Quico no chão.', answer: 'Bola', options: ['Bola','Livro','Flor'] },
  { prompt: 'Cresço no jardim e tenho pétalas.', answer: 'Flor', options: ['Uva','Gato','Flor'] },
  { prompt: 'Tenho páginas e conto histórias.', answer: 'Livro', options: ['Livro','Bola','Gato'] },
  { prompt: 'Cresço em cachos e sou uma fruta.', answer: 'Uva', options: ['Flor','Uva','Livro'] },
] as const
