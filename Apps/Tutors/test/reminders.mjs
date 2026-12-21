import { test } from 'node:test'
import assert from 'node:assert/strict'
import { defaults, preferencesForSession, reminders } from '../src/family/reminderRules.ts'

const now = new Date(2026, 11, 31, 10)
const later = hours => new Date(+now + hours * 3600000).toISOString()
const slot = { id:'abc', version:1, confirmed:false, state:'planned', startsAt:later(24) }
const overview = { next:slot, appointments:[], attempts:[] }
const enabled = { ...defaults, activity:true }
const none = { agenda:false, activity:false, pending:false }

test('avisos de agenda respeitam 24 horas, confirmação e cancelamento por versão', () => {
  assert.deepEqual(reminders(overview, enabled, now), defaults)
  assert.deepEqual(reminders({...overview, next:{...slot,startsAt:later(25)}}, enabled, now), {...none,pending:true})
  assert.deepEqual(reminders({...overview, next:{...slot,confirmed:true}}, enabled, now), {...none,agenda:true})
  assert.deepEqual(reminders({...overview, next:{...slot,startsAt:later(0)}}, enabled, now), none)
  const cancelled = {...slot,state:'cancelled',version:2}
  assert.deepEqual(reminders({...overview, appointments:[cancelled]}, enabled, now), none)
  assert.deepEqual(reminders({...overview, next:cancelled, appointments:[slot]}, enabled, now), none)
})

test('atividade considera apenas rodadas sincronizadas no dia local, sem expor conteúdo', () => {
  const at = hours => ({playedAt:later(hours), game:'privado'})
  const data = {...overview, next:null, attempts:[at(-11),at(1)]}
  assert.deepEqual(reminders(data,enabled,now),none)
  data.attempts.push(at(-10))
  assert.deepEqual(reminders(data,enabled,now),{...none,activity:true})
  assert.deepEqual(reminders(data,defaults,now),none)
  assert.deepEqual(reminders({...data,next:slot},none,now),none)
})

test('preferências isoladas por sessão e criança, removidas ao perder o vínculo', () => {
  const first = preferencesForSession()
  first.set('a',none)
  first.set('b',enabled)
  first.get('a').agenda = true
  assert.deepEqual(first.get('a'),none)
  assert.deepEqual(first.get('b'),enabled)
  assert.deepEqual(preferencesForSession().get('a'),defaults)
  first.retain(new Set(['b']))
  assert.deepEqual(first.get('a'),defaults)
  assert.deepEqual(first.get('b'),enabled)
})
