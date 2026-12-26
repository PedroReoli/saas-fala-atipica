// Formas originais para os cartões. A grade de 100 unidades também é usada nas sequências do Kids.
const ink = '#054776', white = '#fffdf5', yellow = '#ffca42', leaf = '#68c87c'
const coral = '#ff755f', blue = '#79cdf1', tan = '#e8a461', brown = '#ae693f'
const path = (fill, d) => '<path fill="'+fill+'" d="'+d+'"/>'
const line = d => path('none', d)
const oval = (fill,x,y,rx,ry=rx) => '<ellipse fill="'+fill+'" cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'"/>'
const eye = (x,y) => oval(ink,x,y,2)
const eyes = (x,y) => eye(x,y)+eye(100-x,y)
const face = eyes(34,52)+oval(ink,50,61,4,2.5)+line('M50 62q-3 10-11 4M50 62q3 10 11 4')
module.exports = {ink,white,yellow,leaf,coral,blue,tan,brown,path,line,oval,eye,eyes,face}
