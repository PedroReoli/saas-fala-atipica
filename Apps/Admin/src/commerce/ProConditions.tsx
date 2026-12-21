import { useState } from 'react'
import { money, price, type ProLicense } from '../model'

export function ProConditions({ row }: { row: ProLicense }) {
  const plan = row.plan
  const [mode, setMode] = useState(plan ? 'standard' : 'none')
  const gross = (row.monthlyCents ?? 0) + (plan?.discountCents ?? 0)
  const [amount, setAmount] = useState(
    row.monthlyCents === null || plan?.kind === 'trial' ? '' : (gross / 100).toFixed(2).replace('.', ','),
  )
  const [discount, setDiscount] = useState('')
  function preview() {
    try {
      const net = price(amount) - price(discount)
      return net < 0 ? 'O desconto supera a mensalidade.' : money(net) + ' por mês até o vencimento.'
    } catch {
      return 'Informe o preço e o desconto em reais.'
    }
  }
  return (
    <>
      <label>
        Condições da nova vigência
        <select name="mode" value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="none">Sem limite contratual de crianças</option>
          <option value="standard">Plano com limite</option>
          <option value="trial">Teste gratuito</option>
          <option value="coupon">Plano com cupom</option>
        </select>
      </label>
      {plan && plan.kind !== 'standard' && (
        <small>A oferta anterior não se repete. Confira o novo preço antes de confirmar.</small>
      )}
      {mode !== 'none' && (
        <>
          <label>
            Nome do plano
            <input name="planLabel" minLength={2} maxLength={50} required defaultValue={plan?.label} />
          </label>
          <label>
            Limite de crianças ({row.linkedChildren ?? 0} vínculos atuais)
            <input
              type="number"
              name="childLimit"
              required
              min={Math.max(1, row.linkedChildren ?? 0)}
              max={10000}
              defaultValue={plan?.childLimit}
            />
          </label>
        </>
      )}
      {mode === 'trial' ? (
        <p>Uma vez por conta. O teste expira na data abaixo, sem cobrança ou renovação automática.</p>
      ) : (
        <label>
          Mensalidade PRO em reais {mode === 'coupon' ? '(antes do desconto)' : '(0 para isenção)'}
          <input
            name="monthly"
            inputMode="decimal"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </label>
      )}
      {mode === 'coupon' && (
        <>
          <label>
            Código da campanha (uso único por conta)
            <input
              name="coupon"
              required
              maxLength={32}
              pattern="[A-Za-z0-9_\-]{3,32}"
              placeholder="EXEMPLO"
            />
          </label>
          <label>
            Desconto mensal em reais
            <input
              inputMode="decimal"
              name="discount"
              required
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
            />
          </label>
          <output>{preview()}</output>
        </>
      )}
    </>
  )
}
