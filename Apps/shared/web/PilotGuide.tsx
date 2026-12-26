import { useState } from 'react'
import './pilot.css'

const tours = {
  pro: [
    ['Comece pela licença', 'Confira o acesso profissional. Com a licença ativa, cadastre uma criança ou escolha um perfil da lista.'],
    ['Construa o plano', 'Abra o perfil, escolha Plano e combine um objetivo com a família. Na Oficina, prepare uma atividade para o Kids.'],
    ['Compartilhe com cuidado', 'Revise o relatório e escolha o responsável antes de liberar uma orientação. Para avaliar a experiência, abra o painel do piloto.'],
  ],
  manager: [
    ['Encontre sua instituição', 'Escolha a organização ou aceite um convite. Confira o nome antes de alterar dados.'],
    ['Organize a equipe', 'Em Unidades, confira as vagas e a distribuição das turmas. Alguns ajustes ficam reservados à titularidade.'],
    ['Confira o mês', 'Abra Planejamento para comparar horários e faltas. Use apenas totais, sem nomes de pacientes.'],
  ],
  admin: [
    ['Confira o ambiente', 'Antes de alterar um acesso, confira o ambiente e o destinatário. Em testes, use apenas contas fictícias.'],
    ['Organize o piloto', 'Convide uma conta adulta para o piloto. O convite é separado das licenças e dos vínculos.'],
    ['Acompanhe os retornos', 'Revise as avaliações recebidas e atualize a situação de cada uma. Confira as alterações em Auditoria.'],
  ],
}

export function EnvironmentBadge() {
  const stage = import.meta.env.VITE_FALA_ENV
  const local = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])[:/]/i.test(import.meta.env.VITE_API_BASE_URL ?? '')
  const label = local || stage === 'dev' || import.meta.env.DEV ? 'Testes · use dados fictícios'
    : stage === 'staging' ? 'Homologação · use dados fictícios'
    : stage === 'production' ? 'Produção' : 'Ambiente não identificado · confirme antes de usar'
  return <span className="fa-stage">{label}</span>
}

export function PilotGuide({role}: {role: keyof typeof tours}) {
  const steps = tours[role]
  const key = 'fala.guide.' + role + '.1'
  const [temporary, warn] = useState(false)
  const [index, setIndex] = useState(() => {
    try {
      return role !== 'admin' && localStorage.getItem(key) === 'done' ? steps.length : 0
    } catch {
      return 0
    }
  })
  function go(next:number) {
    setIndex(next)
    if (next !== steps.length || role === 'admin') return
    try {
      localStorage.setItem(key, 'done')
      warn(false)
    } catch {
      warn(true)
    }
  }
  const step = steps[index]
  return <div className="fa-pilot">
    <div className="fa-pilot-actions">
      <EnvironmentBadge />
      {!step && <button type="button" onClick={() => go(0)}>Reabrir guia</button>}
    </div>
    {temporary && <p role="status">O navegador não guardou sua preferência. O guia pode reaparecer.</p>}
    {step && <div className="fa-tour">
      <div aria-live="polite">
        <strong>{index + 1} de {steps.length} · {step[0]}</strong>
        <p>{step[1]}</p>
      </div>
      <div className="fa-pilot-actions">
        {index > 0 && <button type="button" onClick={() => go(index - 1)}>Passo anterior</button>}
        <button type="button" onClick={() => go(index + 1)}>{index + 1 === steps.length ? 'Concluir guia' : 'Próximo passo'}</button>
        {index + 1 < steps.length && <button type="button" onClick={() => go(steps.length)}>Pular guia</button>}
      </div>
    </div>}
  </div>
}
