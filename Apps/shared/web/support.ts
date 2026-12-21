export const subjects = ['license','statement','access','training','technical'] as const
export const states = ['received','review','resolved','closed'] as const
export const topics = {
  license:'Licença ou renovação',
  statement:'Dúvida sobre fatura',
  access:'Acesso à conta',
  training:'Orientação de uso',
  technical:'Problema técnico',
}
export const labels = {
  received:'Recebido', review:'Em análise', resolved:'Resolvido', closed:'Encerrado sem solução',
}
export const pageSize = 20
