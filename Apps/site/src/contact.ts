export const email = 'pedrosousa2160@gmail.com'

const drafts = {
  pro: ['Licença FalaAtípica PRO', 'Sou profissional e gostaria de conhecer as condições de licença e solicitar uma demonstração.\nMinha área de atuação é '],
  sponsor: ['Patrocínio do FalaAtípica', 'Gostaria de conversar sobre patrocínio.\nOrganização que represento: \nProposta de apoio: '],
  pilot: ['Piloto do FalaAtípica', 'Gostaria de propor um piloto com dados fictícios.\nMinha instituição: \nO que queremos testar: '],
  collaboration: ['Colaboração com o FalaAtípica', 'Gostaria de contribuir com o projeto usando apenas exemplos fictícios.\nMinha área de atuação é ...\nGostaria de revisar ...\nMinha pergunta ou sugestão é ...'],
  privacy: ['Privacidade no FalaAtípica', 'Gostaria de orientações sobre como exercer meus direitos.'],
  info: ['Conhecer o FalaAtípica', 'Gostaria de saber mais sobre o FalaAtípica.'],
}

export function contact(topic: keyof typeof drafts) {
  const [subject, message] = drafts[topic]
  const body = 'Olá, Pedro!\n\n' + message
  return 'mailto:' + email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body)
}
