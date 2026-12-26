const {white,yellow,leaf,coral,blue,tan,brown,path:p,line:l,oval:o,eye,eyes,face} = require('./shapes.cjs')
const cream = '#ffe1a8'
const pink = '#ffafae'
module.exports = {
  gato: p('#ffac50','M14 49L15 13 38 29Q50 26 62 29L85 13 86 49C98 100 2 100 14 49Z')
    +l('M41 29l2 9M50 28v12M59 29l-2 9M24 60 6 56M24 67 7 72M76 60 94 56M76 67 93 72')+face,
  cachorro: o(cream,50,52,34,35)
    +p(brown,'M35 24Q7 8 6 52Q7 73 21 55ZM65 24Q93 8 94 52Q93 73 79 55Z')
    +p(pink,'M43 65h14v9a7 7 0 0 1-14 0Z')+face,
  urso: o(brown,22,26,15)+o(brown,78,26,15)+o(brown,50,54,38,34)+o(cream,50,65,18,14)+face,
  coelho: o(white,32,32,12,27)+o(white,68,32,12,27)+o(pink,32,30,5,16)+o(pink,68,30,5,16)
    +o(white,50,63,34,29)+eyes(34,60)+p(white,'M44 74h12v10H44Z')+o(pink,50,69,6,4)+l('M50 73v10M26 68 9 65M26 74 10 79M74 68 91 65M74 74 90 79'),
  macaco: o(tan,18,54,13)+o(tan,82,54,13)+p(brown,'M23 33Q28 20 46 19L39 10Q56 9 63 20C98 31 95 90 50 90C12 90 9 55 23 33Z')
    +p(cream,'M50 42C25 25 16 57 30 65C24 92 76 92 70 65C84 57 75 25 50 42Z')+eyes(38,55)+l('M41 68Q50 77 59 68'),
  elefante: o(blue,24,44,19,27)+o(blue,76,44,19,27)+p('#9ad7f7','M39 66C11 61 14 16 50 16C86 16 89 61 57 66V74Q58 84 70 71L79 80Q55 106 39 82Z')
    +eyes(36,47)+l('M39 62h10M39 72h8'),
  sapo: o(leaf,50,57,42,27)+o(leaf,29,36,17)+o(leaf,71,36,17)+o(white,29,36,10)+o(white,71,36,10)
    +eyes(29,37)+p('#ff9e9d','M23 56Q50 62 77 56Q50 92 23 56Z'),
  cavalo: p(brown,'M35 26Q30 14 42 7L50 21Q71 8 86 30L79 31Q96 39 92 62L83 57Q94 77 87 89H48Z')
    +p(tan,'M12 59L31 33 25 11Q39 12 45 24Q67 17 68 45L63 56 78 89H41L40 68Q14 89 12 59Z')
    +o(cream,23,65,15,12)+eye(18,62)+eye(44,40)+l('M39 68 50 57'),
  pato: p(yellow,'M34 49C5 27 41 4 54 22Q64 34 54 47Q73 56 90 42C94 94 20 95 16 65Q15 53 34 49Z')
    +p('#ff9347','M23 31 5 36 24 44Z')+eye(35,29)+p('#ffb234','M35 58Q50 61 71 57Q53 81 35 58Z'),
  passaro: l('M40 70v16h-7M57 70v16h-7')+p(blue,'M26 45C28 8 71 9 72 34L74 49Q76 83 34 70L7 62Z')
    +p(yellow,'M73 32 91 39 73 45Z')+p('#399bd2','M49 45Q42 75 13 57Q34 34 49 45Z')+eye(59,32),
  borboleta: p(coral,'M47 50C18 -16 -16 37 25 56C3 83 37 98 47 63ZM53 50C82 -16 116 37 75 56C97 83 63 98 53 63Z')
    +o(yellow,24,38,7)+o(yellow,76,38,7)+o(tan,50,55,6,22)+l('M50 33Q46 18 38 19M50 33Q54 18 62 19'),
}
