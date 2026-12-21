import { useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { z } from 'zod'
import { Action, QueryState } from '../ui'
import { request } from './api'
import { gameName } from './activityRules'
import type { Session, Overview } from './types'

const goals = z.strictObject({ items: z.array(z.strictObject({
  slot: z.int().min(1).max(5), proId: z.string(), name: z.string(), goal: z.string(), guidance: z.string(), game: z.string(),
  version: z.int().positive(), updatedAt: z.iso.datetime(), status: z.enum(['active', 'completed']),
})).max(25) })

export function Plan({ session, childId, overview }: { session: Session; childId: string; overview: Overview }) {
  const [author, select] = useState('')
  const [rows, setRows] = useState<z.infer<typeof goals>['items']>()
  const [error, fail] = useState(false)
  useEffect(() => {
    let current = true
    setRows(undefined)
    fail(false)
    request('/children/' + encodeURIComponent(childId) + '/care-plan/goals', goals, session)
      .then(value => { if (current) setRows(value.items) })
      .catch(() => { if (current) fail(true) })
    return () => { current = false }
  }, [session, childId, overview])
  if (error) return <QueryState state="error" message="Não foi possível consultar o plano. Use Atualizar para tentar novamente." />
  if (!rows) return <QueryState state="loading" />
  const authors = [...new Map(rows.map(row => [row.proId, row.name])).entries()]
  const visible = authors.some(([id]) => id === author) ? rows.filter(row => row.proId === author) : rows
  return <View style={{ gap: 12 }}>
    <Text accessibilityRole="header" style={{ fontSize: 21, fontWeight: 'bold', color: '#054776' }}>Plano da equipe</Text>
    {!rows.length && <Text>Os objetivos compartilhados pelos profissionais aparecerão aqui.</Text>}
    {authors.length > 1 && <>
      <Action label="Equipe inteira" variant={visible === rows ? 'primary' : 'secondary'} onPress={() => select('')} />
      {authors.map(([id,name]) => <Action key={id} label={name} variant={author === id ? 'primary' : 'secondary'} onPress={() => select(id)} />)}
    </>}
    {visible.map(row => <View key={row.proId + ':' + row.slot} style={{ backgroundColor: 'white', borderRadius: 16, padding: 16, gap: 8 }}>
      <Text>{row.name} · {row.status === 'active' ? 'Em andamento' : 'Concluído'}</Text>
      <Text style={{ fontSize: 19, fontWeight: 'bold', color: '#054776' }}>{row.goal}</Text>
      <Text style={{ fontSize: 17 }}>{row.guidance}</Text>
      <Text>Atividade · {gameName(row.game)}</Text>
    </View>)}
  </View>
}
