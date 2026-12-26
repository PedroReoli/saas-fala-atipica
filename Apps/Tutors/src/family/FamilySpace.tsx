import { useEffect, useMemo, useRef, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { randomUUID } from 'expo-crypto'
import { z } from 'zod'
import { Action, Field, QueryState } from '../ui'
import { ApiError, request } from './api'
import { weeklyCare } from './home'
import { activityWindow, rounds, gameName, conversation } from './activityRules'
import type { Overview, Session } from './types'

const labels = {
  feeling: 'Como me senti',
  event: 'Acontecimento',
  challenge: 'Dificuldade',
  achievement: 'Conquista',
  routine: 'Passo diário',
}
const sections = { journal: 'Diário privado', album: 'Álbum de conquistas', routine: 'Rotina diária' }
type Section = keyof typeof sections
const receipt = z.strictObject({ id: z.uuid() })
const page = z.strictObject({
  items: z
    .array(
      receipt.extend({
        kind: z.enum(['feeling', 'event', 'challenge', 'achievement', 'routine']),
        content: z.string().min(1).max(500),
        starts: z.string().nullable(),
        created: z.iso.datetime(),
        mine: z.boolean(),
        shared: z.boolean(),
      }),
    )
    .max(20),
  more: z.boolean(),
})
type Props = { session: Session; childId: string; data: Overview; denied: () => void }
const answers = [
  [
    'Quem lê o diário?',
    'Seu perfil tem acesso pelo aplicativo. Para enviar uma observação à equipe, use Mensagens e escolha o destinatário.',
  ],
  [
    'Como dividir uma tarefa?',
    'Em Vínculos, convide o outro responsável. Depois que aceitar, use o e-mail dessa conta ao criar um passo da rotina. A pessoa poderá ler apenas esse passo.',
  ],
  [
    'E se o dia não sair como planejado?',
    'A rotina é uma sugestão. Vocês podem mudar de ideia, fazer uma pausa e experimentar de novo quando quiserem.',
  ],
  [
    'Onde estão as orientações?',
    'Em Orientações, veja os objetivos e os resumos de cada profissional. Em Agenda, consulte e confirme os horários.',
  ],
]
export function FamilySpace(props: Props) {
  const [section, select] = useState<Section>('journal')
  const [answer, show] = useState('')
  const { week, care } = useMemo(() => {
    const now = new Date()
    const week = activityWindow(props.data.attempts, props.data.total, now)
    return { week, care: weeklyCare(props.data.appointments, props.data.reports, week.days[0].date, now) }
  }, [props.data])
  const favorite = [...week.games].sort((a, b) => b.count - a.count)[0]
  const date = (value: Date) => value.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })
  const days = week.days.filter((day) => day.count).length
  return (
    <>
      <View style={styles.panel}>
        <Text accessibilityRole="header" style={styles.title}>
          Nossa semana
        </Text>
        <Text style={styles.body}>
          {week.week
            ? `Nos últimos sete dias, vocês brincaram em ${days} ${days === 1 ? 'dia' : 'dias'} e registraram ${rounds(week.week)} no Kids.`
            : 'Ainda não chegaram rodadas dos últimos sete dias. Uma conversa ou brincadeira fora da tela também merece ser lembrada.'}
        </Text>
        <Text style={styles.title}>{date(week.days[0].date)} a {date(week.days[6].date)}</Text>
        <View style={styles.row}>
          {week.days.map(day => <View key={+day.date} style={[styles.dot, day.count > 0 && { backgroundColor: '#DDF5ED' }]}>
            <Text style={styles.label}>{day.date.toLocaleDateString('pt-BR', { weekday: 'short' })}</Text>
            <Text style={styles.title}>{day.count}{day.incomplete ? '+' : ''}</Text>
          </View>)}
        </View>
        <Text style={styles.body}>Consultas concluídas · {care.finished}{'\n'}Orientações em relatórios atualizados · {care.guidance}</Text>
        {favorite && <View style={styles.prompt}>
          <Text style={styles.title}>Para conversar sobre {gameName(favorite.game)}</Text>
          <Text style={styles.body}>{conversation(favorite.game)}</Text>
        </View>}
        {week.partialWeek && (
          <Text style={styles.body}>Resumo parcial das últimas 100 rodadas recebidas. O sinal + indica que pode haver outras rodadas nesse dia.</Text>
        )}
      </View>
      <View style={styles.row}>
        {(Object.keys(sections) as Section[]).map((key) => (
          <Action
            key={key}
            label={sections[key]}
            variant={key === section ? 'primary' : 'secondary'}
            onPress={() => select(key)}
          />
        ))}
      </View>
      <Notebook key={section} {...props} section={section} />
      <View style={styles.panel}>
        <Text accessibilityRole="header" style={styles.title}>
          Dúvidas da família
        </Text>
        {answers.map(([q, a]) => (
          <View key={q} style={{ gap: 8 }}>
            <Action label={q} variant="secondary" onPress={() => show(answer === q ? '' : q)} />
            {answer === q && <Text style={styles.body}>{a}</Text>}
          </View>
        ))}
      </View>
    </>
  )
}

function Notebook({ childId, session, section, denied, data }: Props & { section: Section }) {
  const path = '/children/' + encodeURIComponent(childId) + '/family'
  const [kind, choose] = useState<keyof typeof labels>(
    section === 'journal' ? 'feeling' : section === 'album' ? 'achievement' : 'routine',
  )
  const [content, edit] = useState('')
  const [starts, time] = useState('')
  const [email, address] = useState('')
  const [offset, move] = useState(0)
  const [reload, refresh] = useState(0)
  const [result, list] = useState<z.infer<typeof page>>()
  const [failed, fail] = useState(false)
  const [busy, working] = useState(false)
  const [notice, say] = useState('')
  const [confirm, ask] = useState('')
  const [allow, approve] = useState(false)
  const pending = useRef<{ fingerprint: string; requestId: string } | null>(null)
  const deniedRef = useRef(denied)
  deniedRef.current = denied
  const lock = useRef(false)
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  useEffect(() => {
    let active = true
    list(undefined)
    fail(false)
    ask('')
    request(path + '?section=' + section + '&offset=' + offset, page, session)
      .then((value) => {
        if (active) list(value)
      })
      .catch((error) => {
        if (!active) return
        if (error instanceof ApiError && [401, 403, 404].includes(error.status)) deniedRef.current()
        else fail(true)
      })
    return () => {
      active = false
    }
  }, [session, path, offset, section, reload, data])
  const recipient = email.trim()
  const valid =
    !!content.trim() &&
    (kind !== 'routine' ||
      (/^([01]\d|2[0-3]):[0-5]\d$/.test(starts) && (!recipient || z.email().safeParse(recipient).success)))
  async function save(action?: 'erase' | 'revoke', id?: string) {
    if (lock.current) return
    if (!action && recipient && !allow) {
      approve(true)
      return
    }
    lock.current = true
    working(true)
    say('')
    try {
      if (action && id) await request(path + '/' + id, receipt, session, 'PATCH', { action })
      else {
        const body = {
          kind,
          content: content.trim(),
          ...(kind === 'routine' && { starts, ...(recipient && { recipient }) }),
        }
        const fingerprint = JSON.stringify(body)
        if (pending.current?.fingerprint !== fingerprint)
          pending.current = { fingerprint, requestId: randomUUID() }
        await request(path, receipt, session, 'POST', { ...body, requestId: pending.current.requestId })
        pending.current = null
        edit('')
        time('')
        address('')
        approve(false)
      }
      say(
        action === 'erase'
          ? 'Registro apagado.'
          : action === 'revoke'
            ? 'Passo privado novamente.'
            : 'Registro guardado.',
      )
      move(0)
      refresh((n) => n + 1)
    } catch (e) {
      if (!mounted.current) return
      if (e instanceof ApiError && [401, 403].includes(e.status)) deniedRef.current()
      else {
        say(
          e instanceof ApiError && e.status === 409
            ? 'Confira o e-mail e o vínculo antes de tentar de novo.'
            : 'Alteração não confirmada. Confira a lista antes de repetir.',
        )
        refresh((n) => n + 1)
      }
    } finally {
      lock.current = false
      working(false)
    }
  }
  return (
    <>
      <View style={styles.panel}>
        <Text accessibilityRole="header" style={styles.title}>
          {sections[section]}
        </Text>
        <Text style={styles.body}>
          {section === 'routine'
            ? 'Cada passo se repete diariamente no horário local. Para permitir a leitura por outro responsável vinculado, informe o e-mail dele.'
            : 'Só o seu perfil vê estes textos no aplicativo. Guarde o que quiser lembrar, sem documentos ou informações desnecessárias.'}
        </Text>
        {section === 'journal' && (
          <View style={styles.row}>
            {(['feeling', 'event', 'challenge'] as const).map((k) => (
              <Action
                key={k}
                disabled={busy}
                label={labels[k]}
                variant={kind === k ? 'primary' : 'secondary'}
                onPress={() => choose(k)}
              />
            ))}
          </View>
        )}
        <Field
          label={labels[kind] + ' · texto'}
          value={content}
          maxLength={500}
          multiline
          style={{ minHeight: 90 }}
          editable={!busy}
          onChangeText={(v) => {
            edit(v)
            approve(false)
          }}
        />
        {kind === 'routine' && (
          <>
            <Field
              label="Horário local (HH:MM)"
              value={starts}
              maxLength={5}
              editable={!busy}
              onChangeText={(v) => {
                time(v)
                approve(false)
              }}
            />
            <Field
              label="E-mail do outro responsável (opcional)"
              value={email}
              editable={!busy}
              maxLength={254}
              keyboardType="email-address"
              autoCapitalize="none"
              onChangeText={(v) => {
                address(v)
                approve(false)
              }}
            />
            {allow && <Text style={styles.body}>Confirma que {recipient} pode ler este passo?</Text>}
          </>
        )}
        <Action
          label={
            allow ? 'Confirmar compartilhamento' : recipient ? 'Revisar compartilhamento' : 'Guardar para mim'
          }
          busy={busy}
          disabled={!valid || !result}
          onPress={() => save()}
        />
        {!!notice && (
          <Text accessibilityLiveRegion="polite" style={styles.body}>
            {notice}
          </Text>
        )}
      </View>
      {failed ? (
        <QueryState
          state="error"
          message="Não foi possível consultar os registros."
          onRetry={() => refresh((n) => n + 1)}
        />
      ) : !result ? (
        <QueryState state="loading" />
      ) : (
        <>
          {!result.items.length && <QueryState state="empty" message="Nenhum registro nesta página." />}
          {result.items.map((r) => (
            <View
              style={[styles.panel, r.kind === 'achievement' && { backgroundColor: '#FFF4DA' }]}
              key={r.id}
            >
              <Text style={styles.title}>
                {r.starts ?? new Date(r.created).toLocaleDateString('pt-BR')} · {labels[r.kind]}
              </Text>
              <Text style={styles.body}>{r.content}</Text>
              {!r.mine ? (
                <Text style={styles.body}>Recebido de outro responsável · somente leitura</Text>
              ) : (
                <>
                  {r.shared && (
                    <Action
                      label="Retirar permissão de leitura"
                      disabled={busy}
                      variant="secondary"
                      onPress={() => save('revoke', r.id)}
                    />
                  )}
                  {confirm === r.id ? (
                    <>
                      <Text style={styles.body}>Apagar este texto e retirar qualquer acesso a ele?</Text>
                      <Action
                        label="Confirmar exclusão"
                        disabled={busy}
                        onPress={() => save('erase', r.id)}
                      />
                      <Action label="Cancelar" variant="secondary" onPress={() => ask('')} />
                    </>
                  ) : (
                    <Action
                      label="Apagar registro"
                      disabled={busy}
                      variant="secondary"
                      onPress={() => ask(r.id)}
                    />
                  )}
                </>
              )}
            </View>
          ))}
          {offset > 0 && (
            <Action label="Página anterior" variant="secondary" onPress={() => move(offset - 20)} />
          )}
          {result.more && (
            <Action label="Próxima página" variant="secondary" onPress={() => move(offset + 20)} />
          )}
        </>
      )}
    </>
  )
}
const styles = StyleSheet.create({
  dot: { flexGrow: 1, minWidth: 40, alignItems: 'center', borderRadius: 12, paddingVertical: 10, backgroundColor: '#F3F6FA' },
  label: { color: '#244562', fontSize: 15 },
  prompt: { gap: 6, borderRadius: 12, padding: 12, backgroundColor: '#FFF4DA' },
  panel: { gap: 12, padding: 16, borderRadius: 16, backgroundColor: 'white' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  body: { fontSize: 16, lineHeight: 24, color: '#173D59' },
  title: { fontSize: 19, fontWeight: '700', color: '#054776' },
})
