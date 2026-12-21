import test from 'node:test'
import assert from 'node:assert/strict'
import { commercialTerms } from '../src/model.ts'

test('condições em centavos, teste gratuito e cupom normalizado', () => {
  const data = new FormData()
  data.set('planLabel',' Individual ')
  data.set('childLimit','3')
  data.set('mode','trial')
  data.set('monthly','59,90')
  assert.equal(commercialTerms(data).monthlyCents, 0)
  data.set('mode','coupon')
  data.set('coupon','ab-1')
  data.set('discount','60')
  assert.throws(() => commercialTerms(data))
  data.set('discount','9,90')
  assert.deepEqual(commercialTerms(data), {
    monthlyCents: 5990, plan: { label:'Individual', childLimit:3, kind:'coupon', coupon:'AB-1', discountCents:990 },
  })
  data.set('mode','none')
  assert.equal(commercialTerms(data).plan, null)
})
