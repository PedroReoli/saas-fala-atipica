import assert from 'node:assert/strict'
import test from 'node:test'
import { appendSection, models } from '../src/clinical/ReportModels.ts'

test('cada área oferece perguntas próprias e só inclui texto escrito pelo profissional', () => {
  assert.deepEqual(
    models.map(({ name }) => name),
    ['Psicologia', 'Fonoaudiologia', 'Terapia ocupacional', 'Pedagogia', 'Psicopedagogia'],
  )
  for (const { sections } of models) {
    let text = 'Início'
    for (const [title, question] of sections) {
      assert.equal(appendSection(text, title, '  '), null)
      text = appendSection(text, title, ' Observação sintética ')
      assert.ok(text.endsWith(title + '\nObservação sintética'))
      assert.ok(!text.includes(question))
    }
    assert.ok(text.startsWith('Início\n\n'))
  }
})

test('personalizar o título respeita o limite da API sem truncar o resumo', () => {
  const base = 'a'.repeat(3995)
  assert.equal(appendSection(base, 'B', 'C'), base + '\n\nB\nC')
  assert.equal(appendSection(base, 'B', 'CD'), null)
  assert.equal(appendSection('', ' ', 'texto'), null)
  assert.equal(appendSection('', 'duas\nlinhas', 'texto'), null)
  assert.equal(appendSection('', 'Meu título', 'a\nb'), 'Meu título\na\nb')
})
