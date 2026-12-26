import test from 'node:test'
import assert from 'node:assert/strict'
import { appendOutline, outline } from '../src/clinical/InterviewModel.ts'
import { models } from '../src/clinical/ReportModels.ts'

test('cinco especialidades têm anamnese e evolução próprias', () => {
  const prompts = new Set()
  for (const model of models) {
    const interview = outline(model.name, false, [])
    const progress = outline(model.name, true, model.sections.map(([title]) => title))
    assert.equal(interview.length, 5)
    assert.equal(progress.length, 5)
    prompts.add(interview[2])
  }
  assert.equal(prompts.size, 5)
})

test('personalização preserva o rascunho, ignora tópicos vazios e respeita o limite da nota', () => {
  assert.equal(appendOutline('Antes', 'Área', [' A ', '']), 'Antes\n\nÁrea\n\nA')
  assert.equal(appendOutline('', 'Área', ['  ']), null)
  assert.equal(appendOutline('x'.repeat(8000), 'Área', ['A']), null)
})
