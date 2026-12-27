import type { Audience } from './catalog'
import { products } from '../products'

export const media = {
  pedro: ['pedro-falaatipica.png', 'Pedro Lucas apresentando o FalaAtípica no UniFOA', 'Pedro Lucas Reis de Oliveira Sousa'],
  kids: ['demo/kids.png', products[0].alt, 'Kids · menu de jogos'],
  tutors: ['demo/tutors.png', products[1].alt, 'Tutors · hoje'],
  pro: ['demo/pro.png', products[2].alt, 'PRO · agenda'],
  institution: ['demo/institution.png', products[3].alt, 'Institution · turma Girassol'],
  board: ['slides/03-comunicacao.png', 'Prancha com opções para pedir ajuda, água ou uma pausa', 'Kids · Quero dizer'],
  train: ['slides/04-aventura.png', 'Ilustração de um trem e uma escolha de personagem', 'Kids · mapa de aventuras'],
  plan: ['slides/04-orientacoes.png', 'Plano com a proposta de encontrar três frutas', 'Tutors · orientações'],
  home: ['slides/05-em-casa.png', 'Resumo semanal com acesso ao diário privado', 'Tutors · em casa'],
  avatar: ['demo/avatar.png', 'Editor do personagem do Kids', 'Kids · meu avatar'],
} as const

type Visual = keyof typeof media | 'bola' | 'banana' | 'arvore' | 'livro'
type Slide = [chapter: string, heading: string, text: string, image: Visual, example?: string]
type Deck = { action: string; href: string; slides: Slide[] }

export const decks: Record<Audience, Deck> = {
  projeto: {
    action: 'Conhecer a trajetória de Pedro', href: '/sobre/',
    slides: [
      ['A origem', 'E se o primeiro pedido vier por um gesto?', 'Ao acompanhar uma prima com atraso de fala, Pedro Lucas levou uma pergunta de casa para o TCC de Sistemas de Informação no UniFOA. Como a tecnologia poderia ajudar nessa conversa?', 'pedro'],
      ['A criança', '“Quero uma pausa” também é uma escolha.', 'No Kids, a criança pode apontar uma figura, escolher uma aventura ou chamar alguém para brincar. O adulto acompanha o que despertou interesse.', 'board'],
      ['O jogo', 'Uma bola na tela. Outra na sala.', 'Em Igual ou Diferente, duas bolas podem ter cores diferentes. Depois, a dupla procura outra bola pela casa. É uma das 22 propostas sem tela dos 11 jogos.', 'bola', '“Você achou a bola azul!”'],
      ['A família', 'O que aconteceu depois?', 'No Tutors, o responsável consulta a orientação da semana e escolhe o que guardar no diário ou compartilhar com um profissional.', 'home'],
      ['A equipe', 'Uma pergunta para a próxima sessão.', 'O PRO reúne agenda, plano e relatos compartilhados. Até cinco profissionais podem acompanhar uma criança. Cada um acessa o que seu vínculo permite.', 'pro'],
      ['A instituição', 'A turma entra na conversa com autorização.', 'A escola ou clínica organiza equipes e recursos. O responsável confere o convite de matrícula. As notas privadas do atendimento ficam fora do painel institucional.', 'institution'],
      ['Próximo passo', 'Conheça a pesquisa. Experimente o percurso.', 'O artigo do UniFOA relata a experiência com o protótipo. A versão atual está em preparação para testes com dados fictícios. Ainda precisamos avaliar os resultados na rotina das famílias.', 'pedro'],
    ],
  },
  familias: {
    action: 'Ver como funciona o convite', href: '/#duvidas',
    slides: [
      ['Em casa', 'Apontou para a banana. E agora?', 'Imagine a hora do lanche. Seu filho mostra o que quer. Você pode acompanhar o gesto, colocar a escolha em palavras e seguir o lanche sem pedir que ele repita.', 'banana', '“Você quer banana!”'],
      ['Para começar', 'A primeira conversa é com o profissional.', 'Pergunte a quem acompanha a criança qual atividade faz sentido para vocês. O profissional com licença aprovada convida a família. Baixar o app sozinho não libera o acesso.', 'tutors'],
      ['No Kids', 'Uma aventura com a cara da criança.', 'Ela pode escolher o cabelo do personagem, colocar óculos ou aparelho auditivo e decidir o que quer explorar. O responsável pode criar uma história com até seis páginas e escolher quando ouvir a narração.', 'avatar'],
      ['No ritmo de vocês', 'Quando a criança pede uma pausa, a brincadeira pode parar.', 'Em Quero dizer, ela pode mostrar que precisa de ajuda. Na sessão do Kids, o responsável pode associar até seis frases a um catálogo de 30 figuras e ampliar os cartões. Há também uma brincadeira sem pontos com as figuras escolhidas.', 'board'],
      ['Uma ideia sem tela', 'Abra um livro na página que ela escolher.', 'Siga o interesse da criança. Se apontar o gato, você pode comentar o que ele faz e esperar. Vale usar o idioma de casa, sinais ou figuras.', 'livro', '“O gato dorme.”'],
      ['No Tutors', 'Leve uma lembrança para a próxima conversa.', 'No diário, você pode guardar o que aconteceu. Para compartilhar, escolha o profissional e o registro. As orientações da equipe ficam disponíveis para consultar depois.', 'home'],
      ['Para levar', '“O que podemos experimentar esta semana?”', 'Leve essa pergunta à equipe. Se algo preocupa você na fala, na compreensão ou na audição, procure avaliação sem esperar pelos resultados dos jogos.', 'plan'],
    ],
  },
  instituicoes: {
    action: 'Propor um piloto institucional', href: '/parcerias/',
    slides: [
      ['Coordenação', 'Quem está na turma Girassol?', 'Para uma escola ou clínica, uma lista de nomes é só o começo. No Institution, a coordenação organiza turmas, acompanha convites e consulta a situação da licença.', 'institution'],
      ['Organização', 'Prepare o próximo período de uma vez.', 'Cadastre até 25 turmas por vez e convide a equipe. A licença da organização é separada da licença individual dos profissionais.', 'arvore', 'Exemplo · Girassol de manhã, Ipê à tarde'],
      ['Entrada da família', 'A família sabe qual convite está aceitando.', 'Antes de autorizar a matrícula, o responsável confere a instituição e a turma. O convite não abre o diário privado da família.', 'tutors'],
      ['Rotina', 'Uma atividade que cabe na sala.', 'Imagine uma turma guardando livros. A criança pode indicar onde colocar o livro, aproximá-lo de outro ou escolher uma figura. O adulto acompanha a iniciativa.', 'livro', '“Vamos colocar os livros juntos?”'],
      ['Equipe', 'Uma sala livre na hora certa.', 'A coordenação organiza recursos e reservas. Quem acompanha a criança trabalha no PRO, com agenda própria e acesso conforme o vínculo.', 'pro'],
      ['Privacidade', 'O que a coordenação precisa ver?', 'A organização acompanha a turma sem abrir notas clínicas individuais. Os indicadores coletivos estão em avaliação com dados fictícios.', 'institution'],
      ['Piloto', 'Teste com uma turma fictícia.', 'Convide um responsável de teste, confira uma matrícula e simule uma reserva. Depois, avaliem juntos o que ficou claro e onde a equipe precisou de ajuda.', 'arvore', 'Uma turma · Uma família · Uma reserva'],
    ],
  },
  psicologos: {
    action: 'Solicitar uma demonstração PRO', href: '/profissionais/',
    slides: [
      ['Na sessão', 'Como a criança pediu ajuda?', 'Um placar não conta se ela apontou sozinha ou se alguém mostrou uma figura primeiro. No PRO, a observação do profissional pode dar contexto à rodada.', 'board'],
      ['Observação', 'Uma escolha pode abrir a conversa.', 'No mapa de aventuras, a criança escolhe quem vai no trem. Observe como ela participa, que apoio recebeu e quando quis parar.', 'train'],
      ['Registro', 'Descreva o que você viu.', 'Separe a situação, o apoio oferecido e a resposta. Este exemplo fictício registra um comportamento sem atribuir uma intenção à criança.', 'bola', '“Depois que mostrei duas figuras, apontou para a bola.”'],
      ['Continuidade', 'O que mudou entre duas sessões?', 'Compare 7 ou 30 dias no mesmo jogo e nível. Consulte os registros mensais por habilidade. Uma primeira tentativa pode incluir ajuda. Use a comparação para formular uma pergunta à família.', 'pro'],
      ['Para casa', 'Transforme uma ideia em orientação.', 'Escolha uma das 11 fichas para casa ou monte uma prancha com até seis cartões. Imprima as figuras e acrescente as instruções ao plano para a família.', 'plan'],
      ['Devolutiva', 'Escolha o que a família recebe.', 'Personalize a orientação e revise a devolutiva antes de liberar o relatório ao responsável escolhido. Suas anotações privadas permanecem separadas da devolutiva.', 'home'],
      ['Acesso PRO', 'Traga uma situação fictícia para a demonstração.', 'Experimente o caminho da sessão à orientação familiar. A solicitação de licença passa por análise da administração antes da liberação dos convites.', 'pro'],
    ],
  },
}
