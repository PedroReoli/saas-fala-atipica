import assert from 'node:assert/strict'
import test from 'node:test'
import { handouts, appendInvitation, invitation, supports, guidanceLimit } from '../src/clinical/homePracticeModel.ts'
import { ideas } from '../src/clinical/activityLibrary.ts'
import { series, summarizeMonths, teamDraft } from '../src/clinical/followupModel.ts'

test('folha aceita apenas uma proposta do catálogo ou a biblioteca completa', () => {
  assert.equal(handouts().length, 11)
  assert.deepEqual(handouts('desconhecida'), [])
  assert.deepEqual(handouts(''), [])
  for (const idea of ideas) {
    const cards = handouts(idea.game)
    assert.equal(cards.length, 1)
    assert.deepEqual(Object.keys(cards[0]).sort(), ['closing', 'goal', 'guidance', 'reflection'])
    assert.equal(cards[0].goal, idea.goal)
  }
})

test('33 devolutivas editáveis respeitam o texto anterior, a pausa e o limite do relatório', () => {
  const proposals = new Set()
  for (const idea of ideas) for (const support of supports) {
    const text = invitation(idea.game, support.name)
    proposals.add(text)
    assert.ok(text.includes(idea.guidance) && text.includes(support.example) && text.includes('pausa'))
    assert.equal(appendInvitation('Anterior', text), 'Anterior\n\n' + text)
    assert.equal(appendInvitation(text, text), null)
    const prefix = 'a'.repeat(guidanceLimit - text.length - 2)
    assert.equal(appendInvitation(prefix, text).length, guidanceLimit)
    assert.equal(appendInvitation(prefix + 'b', text), null)
  }
  assert.equal(proposals.size, 33)
  assert.equal(invitation('palavras', ''), '')
  assert.equal(invitation('', supports[0].name), '')
})

test('série pondera oportunidades e distingue falta de registro de zero ocorrências', () => {
  const a = { month: '2026-01', occurrences: 0, opportunities: 1, samples: 1 }
  const b = { month: '2026-03', occurrences: 9, opportunities: 9, samples: 3 }
  assert.equal(summarizeMonths([]), null)
  assert.equal(summarizeMonths([a]).percent, 0)
  assert.deepEqual(summarizeMonths(series.parse({ items: [a, b] }).items),
    { occurrences: 9, opportunities: 10, samples: 4, percent: 90 })
  for (const items of [[a, a], [b, a], [{ ...a, month: '2026-13' }], [{ ...a, occurrences: 2 }]]) {
    assert.equal(series.safeParse({ items }).success, false)
  }
})

test('revisão de plano exige nova data e não reutiliza atas ou texto incompleto', () => {
  const plan = 'Plano conjunto · Pedir ajuda\nOferecer duas opções\nPróximo passo · Rever amanhã'
  assert.deepEqual(teamDraft('plan', plan), { title: 'Pedir ajuda', detail: 'Oferecer duas opções', action: '' })
  assert.equal(teamDraft('meeting', plan), null)
  assert.equal(teamDraft('activity', plan), null)
  assert.equal(teamDraft('plan', plan + '\nextra'), null)
  assert.equal(teamDraft('activity', plan.replace('Plano conjunto', 'Atividade')).action, 'Rever amanhã')
})
