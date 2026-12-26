import test from 'node:test'
import assert from 'node:assert/strict'
import { parsePilot } from '../../shared/web/pilotModel.ts'

test('o painel diferencia ausência de convite e avaliação com retorno', () => {
  const item = {id:1,created:'2026-12-26T00:00:00.000Z',rating:4,status:'resolved',category:'accessibility'}
  assert.equal(parsePilot({state:'none',revision:0,items:[]}).state,'none')
  const response = {state:'active',revision:2,items:[item]}
  assert.equal(parsePilot(response).items[0].status,'resolved')
  for (const change of [{category:'constructor'}, {status:'unknown'}, {rating:0}, {rating:6}, {created:'-'}])
    assert.throws(() => parsePilot({...response,items:[{...item,...change}]}))
  assert.throws(() => parsePilot({...response,items:Array(21).fill(item)}))
  assert.throws(() => parsePilot({...response,state:'constructor'}))
  assert.throws(() => parsePilot({...response,revision:-1}))
  assert.throws(() => parsePilot(undefined))
})
