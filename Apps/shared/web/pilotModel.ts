export const categories = {
  navigation:'Navegação', performance:'Velocidade', content:'Conteúdo',
  accessibility:'Acessibilidade', other:'Experiência geral',
}
export const statuses = {new:'Recebida', reviewing:'Em análise', resolved:'Resolvida'}
export const states = {
  none:'Não há convite para esta conta.',
  invited:'Você recebeu um convite para avaliar o aplicativo. Participar é opcional. A administração verá sua conta, tema e nota. Você pode sair quando quiser.',
  active:'Sua participação está ativa. A administração verá sua conta, tema e nota.',
  suspended:'Sua participação está suspensa.',
  declined:'Você não está participando do piloto.',
}
export type Pilot = {
  state:keyof typeof states
  revision:number
  items:Array<{id:number; category:keyof typeof categories; rating:number; status:keyof typeof statuses; created:string}>
}
export function parsePilot(value:unknown):Pilot {
  const data = value as Pilot
  if (!data || !Object.hasOwn(states,data.state) || !Number.isSafeInteger(data.revision) || data.revision < 0 ||
    !Array.isArray(data.items) || data.items.length > 20 || !data.items.every(row =>
      row && Number.isSafeInteger(row.id) && Object.hasOwn(categories,row.category) &&
      Number.isInteger(row.rating) && row.rating >= 1 && row.rating <= 5 &&
      Object.hasOwn(statuses,row.status) && typeof row.created === 'string' && Number.isFinite(Date.parse(row.created))
    )) throw Error('Resposta do piloto inválida.')
  return data
}
