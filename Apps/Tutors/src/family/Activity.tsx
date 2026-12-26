import { SupportHub } from './SupportHub'
import { Calendar } from './Calendar'
import { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Award, CalendarDays, CheckCircle } from 'lucide-react-native'
import { COLORS } from '../constants/colors'
import { Action, QueryState } from '../ui'
import { activityWindow, agenda, appointmentInfo, conversation, duration, gameName, latestGuidance, rounds } from './activityRules'
import type { Appointment, Attempt, Overview, Session } from './types'

type Section = 'Hoje' | 'Progresso' | 'Agenda'
type Props = {
  data: Overview
  session: Session
  childId: string
  denied: () => void
  section: Section
  open: (section: Section | 'Orientações' | 'Mensagens' | 'Vínculos' | 'Em casa') => void
  confirm: (appointment: Appointment) => void
  busy: boolean
}
type VisitProps = Pick<Props, 'data' | 'busy' | 'confirm'> & { now: Date }
const ink = COLORS.BACKGROUND_BLUE
const syncNote = 'Só aparecem rodadas sincronizadas. Se faltar alguma, confira a conexão no Kids.'

function when(iso: string) {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

function Heading({ children }: { children: string }) {
  return <Text accessibilityRole="header" style={styles.heading}>{children}</Text>
}

function Visit({ item, data, now, busy, confirm }: VisitProps & { item: Appointment }) {
  const { label, canConfirm } = appointmentInfo(item, now)
  const professional = data.contacts.find(contact => contact.id === item.proId)
  return (
    <View style={styles.stack}>
      <View style={styles.row}>
        <CalendarDays size={22} color={ink} accessible={false} />
        <Text style={styles.title}>{when(item.startsAt)}</Text>
      </View>
      <Text style={styles.body}>{professional ? professional.name + ' · ' : ''}{item.durationMinutes} min</Text>
      <View style={styles.row}>
        {item.confirmed && item.state === 'planned' && <CheckCircle accessible={false} size={19} color={ink} />}
        <Text style={styles.body} accessibilityLiveRegion="polite">{label}</Text>
      </View>
      {canConfirm && <Action label="Confirmar presença" hint={'Atendimento de ' + when(item.startsAt)}
        disabled={busy} onPress={() => confirm(item)} />}
    </View>
  )
}

function ScheduleGroup({ title, items, ...props }: VisitProps & { title: string; items: Appointment[] }) {
  const [limit, setLimit] = useState(5)
  if (!items.length) return null
  return (
    <View style={styles.paper}>
      <Heading>{title}</Heading>
      {items.slice(0, limit).map(item => (
        <View key={item.id} style={styles.line}><Visit item={item} {...props} /></View>
      ))}
      {items.length > limit && <Action label="Ver mais horários" variant="secondary" onPress={() => setLimit(n => n + 5)} />}
    </View>
  )
}

function History({ items }: { items: Attempt[] }) {
  const [limit, setLimit] = useState(10)
  return (
    <View style={styles.paper}>
      <Heading>Histórico de atividades</Heading>
      {items.slice(0, limit).map(item => (
        <View style={styles.line} key={item.id}>
          <Text style={styles.subtle}>{when(item.playedAt)}</Text>
          <Text style={styles.title}>{gameName(item.game)}</Text>
          <Text style={styles.body}>Nível {item.level} · {duration(item.seconds)}</Text>
          <Text style={styles.body}>Acertos na primeira tentativa · {item.correct} de {item.correct + item.wrong}</Text>
        </View>
      ))}
      {items.length > limit && <Action label="Ver mais rodadas" variant="secondary" onPress={() => setLimit(n => n + 10)} />}
    </View>
  )
}

function Progress({ data, window }: { data: Overview; window: ReturnType<typeof activityWindow> }) {
  const { history, days, week, partialWeek } = window
  if (!data.total) return (
    <>
      <QueryState state="empty" message="O histórico começa com a primeira rodada no Kids. Vocês também podem brincar sem tela." />
      <Text style={styles.subtle}>{syncNote}</Text>
    </>
  )
  const peak = Math.max(1, ...days.map(day => day.count))
  return (
    <>
      <View style={styles.paper}>
        <Heading>Últimos 7 dias</Heading>
        <Text style={styles.highlight}>{partialWeek ? 'Pelo menos ' : ''}{rounds(week)}</Text>
        {days.map(({ date, count, incomplete }) => {
          const label = date.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'numeric' })
          const amount = incomplete ? (count ? 'pelo menos ' + rounds(count) : 'sem dados suficientes') : rounds(count)
          return (
            <View key={date.getTime()} style={styles.row} accessible accessibilityLabel={label + ', ' + amount}>
              <Text style={styles.day}>{label}</Text>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${100 * count / peak}%` }]} />
              </View>
              <Text style={styles.quantity}>{incomplete ? (count ? count + '+' : '—') : count}</Text>
            </View>
          )
        })}
        <Text style={styles.subtle}>Rodadas por dia no horário local. A semana e a lista abaixo usam até as 100 rodadas mais recentes.</Text>
        {partialWeek && <Text style={styles.subtle}>O sinal + indica uma contagem parcial. O traço indica um dia fora da lista disponível.</Text>}
        <Text style={styles.subtle}>{syncNote}</Text>
      </View>
      {window.games.length > 0 && (
        <View style={styles.paper}>
          <Heading>Brincadeiras da semana</Heading>
          <Text style={styles.subtle}>
            {partialWeek ? 'Resumo parcial das últimas 100 rodadas.' : 'Rodadas sincronizadas nos últimos 7 dias.'}
            {' '}O tempo indica quanto durou a brincadeira. Cada criança tem seu ritmo.
          </Text>
          {window.games.map(({ game, count, seconds }) => (
            <View style={styles.line} key={game}>
              <Text style={styles.title}>{gameName(game)}</Text>
              <Text style={styles.body}>{rounds(count)} · {duration(seconds)}</Text>
            </View>
          ))}
        </View>
      )}
      <View style={styles.stack}>
        <Heading>Desde o início</Heading>
        {window.games.length > 1 && <Text style={styles.title}>Exploraram {window.games.length} brincadeiras diferentes nesta semana!</Text>}
        {days.filter(day => day.count > 0).length > 1 && <Text style={styles.body}>Vocês voltaram a brincar em dias diferentes. Toda pausa é bem-vinda.</Text>}
        <Text style={styles.body}>{rounds(data.total)} no total.</Text>
        <Text style={styles.body}>Os jogos têm desafios diferentes. Mesmo na primeira tentativa, a criança pode ter recebido uma dica. Os acertos não medem a fala nem a compreensão no dia a dia.</Text>
        {data.achievements.map(name => (
          <View key={name} style={styles.row}>
            <Award size={23} color={ink} accessible={false} />
            <Text style={styles.title}>{name}</Text>
          </View>
        ))}
      </View>
      <History key={history[0]?.id} items={history} />
    </>
  )
}

export function Activity({ data, section, open, confirm, busy, session, childId, denied }: Props) {
  const now = new Date()
  const window = activityWindow(data.attempts, data.total, now)
  if (section === 'Progresso') return <Progress data={data} window={window} />

  const { upcoming, started, cancelled, earlier } = agenda(data.appointments, data.next, now)
  const visitProps = { data, confirm, busy, now }
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const zoneLabel = 'Horário do aparelho' + (zone ? ' · ' + zone.replaceAll('_', ' ') : '')
  if (section === 'Agenda') return (
    <>
      <Text style={styles.subtle}>{zoneLabel}</Text>
      <Calendar {...{ now, session, childId, denied }} visits={data.appointments} />
      <ScheduleGroup title="Em andamento" items={started} {...visitProps} />
      {!upcoming.length && <QueryState state="empty" message="Nenhum atendimento futuro agendado." />}
      <ScheduleGroup title="Próximos atendimentos" items={upcoming} {...visitProps} />
      <ScheduleGroup title="Cancelamentos" items={cancelled} {...visitProps} />
      <ScheduleGroup title="Atendimentos anteriores" items={earlier} {...visitProps} />
    </>
  )

  const latest = window.history[0]
  const guidance = latestGuidance(data.reports)
  const next = started[0] ?? upcoming[0]
  return (
    <>
      <SupportHub key={childId} open={open} hasContact={data.contacts.length > 0} />
      <View style={styles.summary}>
        <Text style={styles.highlight} accessibilityRole="header">
          {window.today ? (window.partialToday ? 'Pelo menos ' : '') + rounds(window.today) + ' hoje' : 'Sem rodadas sincronizadas hoje'}
        </Text>
        {latest ? <Text style={styles.body}>Última atividade · {gameName(latest.game)}, {when(latest.playedAt)}</Text>
          : <Text style={styles.body}>Para menores de 2 anos, prefira brincar sem tela. Veja ideias para o adulto no Espaço de acolhimento.</Text>}
        {latest && <Text style={styles.body}>Para conversar depois do jogo · {conversation(latest.game)}</Text>}
        {latest && <Text style={styles.subtle}>Um gesto, um olhar ou uma escolha também podem ser uma resposta. Se preferirem, retomem em outro momento.</Text>}
        <Text style={styles.body}>{window.partialWeek ? 'Pelo menos ' : ''}{rounds(window.week)} nos últimos 7 dias.</Text>
        {window.partialWeek && <Text style={styles.subtle}>Contagem limitada às 100 rodadas mais recentes.</Text>}
        {window.today === 0 && <Text style={styles.subtle}>{syncNote}</Text>}
        <Action label="Ver progresso" variant="secondary" onPress={() => open('Progresso')} />
      </View>
      <View style={styles.paper}>
        <Heading>{started.length ? 'Em andamento' : 'Próximo atendimento'}</Heading>
        {next ? <><Visit item={next} {...visitProps} /><Text style={styles.subtle}>{zoneLabel}</Text></>
          : <Text style={styles.body}>Nenhum horário marcado.</Text>}
        <Action label="Ver agenda" variant="secondary" onPress={() => open('Agenda')} />
      </View>
      <View style={styles.stack}>
        <Heading>{guidance ? 'Última orientação' : 'Próxima atividade'}</Heading>
        {guidance ? (
          <>
            <Text style={styles.subtle}>{when(guidance.updatedAt)}</Text>
            <Text style={styles.body} numberOfLines={4}>{guidance.guidance}</Text>
            <Action label="Ler orientações" variant="secondary" onPress={() => open('Orientações')} />
          </>
        ) : (
          <Text style={styles.body}>Ainda não há orientações compartilhadas. Se quiser uma ideia sem tela, abra o Espaço de acolhimento.</Text>
        )}
        {data.contacts.length > 0 && (
          <Action label="Conversar com o profissional" variant="secondary" onPress={() => open('Mensagens')} />
        )}
        {data.contacts.length > 0 && (
          <Action label="Abrir diário de casa" hint="Escolha o profissional com quem deseja compartilhar um registro" variant="secondary" onPress={() => open('Mensagens')} />
        )}
      </View>
    </>
  )
}

const styles = StyleSheet.create({
  stack: { gap: 10 },
  paper: { backgroundColor: COLORS.TEXT_WHITE, borderRadius: 16, padding: 16, gap: 12 },
  summary: {
    backgroundColor: COLORS.TEXT_WHITE, borderRadius: 16, padding: 16, gap: 10,
    borderTopWidth: 4, borderTopColor: COLORS.YELLOW,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  line: { paddingTop: 12, borderTopWidth: 1, borderColor: '#D7E1EF', gap: 4 },
  highlight: { fontSize: 26, fontWeight: '800', color: ink },
  heading: { fontSize: 21, fontWeight: '700', color: ink },
  title: { fontSize: 17, fontWeight: '700', color: ink, flexShrink: 1 },
  body: { fontSize: 16, color: COLORS.TEXT_BLACK, flexShrink: 1 },
  subtle: { fontSize: 15, color: '#405970' },
  day: { width: '43%', fontSize: 15, color: COLORS.TEXT_BLACK },
  track: { flex: 1, height: 10, backgroundColor: '#E2EBF5', borderRadius: 5 },
  fill: { height: 10, backgroundColor: ink, borderRadius: 5 },
  quantity: { color: ink, fontSize: 16, fontWeight: '700', minWidth: 32, textAlign: 'right' },
})
