import { TeamSharing } from './TeamSharing'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { randomUUID } from 'expo-crypto'
import { Action, Field, QueryState } from '../ui'
import { COLORS } from '../constants/colors'
import { ApiError, invite, revoke, send } from './api'
import type { Child, Overview, Session } from './types'
import { filterGuides, isEntry, journalPrefix, prompts, validMessage } from './home'
import type { createDrafts } from './drafts'

type Props = {
  data: Overview
  drafts: ReturnType<typeof createDrafts>
  session: Session
  child: Child
  section: 'Orientações' | 'Mensagens' | 'Vínculos'
  refresh: () => void
  denied: () => void
}

const date = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

function useSubmission(denied: () => void) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const locked = useRef(false)
  const active = useRef(true)

  useLayoutEffect(() => {
    active.current = true
    return () => {
      active.current = false
    }
  }, [])

  async function submit<T>(request: () => Promise<T>, confirmed: (result: T) => void, failure: string) {
    if (locked.current) return
    locked.current = true
    setBusy(true)
    setError('')
    let value: T
    try {
      value = await request()
    } catch (cause) {
      if (!active.current) return
      if (cause instanceof ApiError && cause.missingRecipient) setError(cause.message)
      else if (cause instanceof ApiError && [401, 403, 404].includes(cause.status)) denied()
      else setError(failure)
      return
    } finally {
      locked.current = false
      if (active.current) setBusy(false)
    }
    if (active.current) confirmed(value)
  }

  return { submit, busy, error, reset: () => setError('') }
}

function Reports({ data, child, session }: Props) {
  const [search, find] = useState('')
  const [library, toggle] = useState(false)
  const [author, select] = useState('')
  const [limit, more] = useState(5)
  const reports = useMemo(() => data.reports.filter((item) => item.childId === child.id && item.tutorId === session.user.id), [data.reports, child.id, session.user.id])
  const authors = useMemo(() => [...new Set(reports.filter(item => item.guidance).map(item => item.proId))], [reports])
  const visible = useMemo(() => library ? filterGuides(reports, author, search) : reports, [library, author, search, reports])
  if (!reports.length) {
    return (
      <QueryState
        state="empty"
        message="Quando um profissional compartilhar um relatório com você, ele aparecerá aqui."
      />
    )
  }

  return (
    <>
      <View style={styles.panel}>
        <Text accessibilityRole="header" style={styles.title}>Biblioteca de orientações</Text>
        <Text style={styles.text}>Releia as sugestões que os profissionais escolheram compartilhar nos relatórios.</Text>
        <Action label={library ? 'Mostrar relatórios completos' : 'Pesquisar orientações'} variant="secondary"
          onPress={() => { toggle(!library); more(5) }} />
        {library && <>
          <Field label="Buscar nas orientações" maxLength={90} value={search} onChangeText={v => { find(v); more(5) }} />
          <Action label="Todos os profissionais" variant={author ? 'secondary' : 'primary'} onPress={() => { select(''); more(5) }} />
          {authors.map((id, index) => <Action key={id}
            label={'Sugestões de ' + (data.contacts.find(item => item.id === id)?.name ?? 'profissional ' + (index + 1))}
            variant={id === author ? 'primary' : 'secondary'} onPress={() => { select(id); more(5) }} />)}
          <Text style={styles.meta} accessibilityLiveRegion="polite">{visible.length ? 'Resultados · ' + visible.length : 'Nenhuma orientação encontrada. Tente outra palavra ou consulte os relatórios completos.'}</Text>
        </>}
      </View>
      {visible.slice(0, limit).map((report) => {
        const contact = data.contacts.find((item) => item.id === report.proId)
        return (
          <View key={report.id} style={styles.panel}>
            <Text style={styles.meta}>
              {contact?.name ?? 'Profissional'} · {date(report.updatedAt)}
            </Text>
            {report.guidance && (
              <>
                <Text accessibilityRole="header" style={styles.title}>
                  Orientação para a família
                </Text>
                <Text selectable style={styles.text}>
                  {report.guidance}
                </Text>
              </>
            )}
            {!library && <>
            <Text accessibilityRole="header" style={styles.title}>
              Resumo do atendimento
            </Text>
            <Text selectable style={styles.text}>
              {report.summary}
            </Text>
            </>}
          </View>
        )
      })}
      {visible.length > limit && <Action label={library ? 'Ver mais orientações' : 'Ver mais relatórios'} onPress={() => more(limit + 5)} />}
    </>
  )
}

type ConversationProps = Props & { contact: Child; change?: () => void }

function Conversation({ data, session, child, refresh, denied, contact, change, drafts }: ConversationProps) {
  const [draft, setDraft] = useState(() => drafts.read(contact.id))
  const [sent, setSent] = useState(false)
  const [journal, showJournal] = useState(false)
  const prompt = prompts.find(([title]) => draft.startsWith(journalPrefix(title)))
  function edit(value: string) {
    drafts.edit(contact.id, value)
    setDraft(value)
    setSent(false)
    reset()
  }
  const { submit, busy, error, reset } = useSubmission(denied)
  const mine = session.user.id
  const messages = data.messages.filter(
    (item) =>
      (item.senderId === mine && item.recipientId === contact.id) ||
      (item.senderId === contact.id && item.recipientId === mine),
  )

  const visible = journal ? messages.filter(item => isEntry(item, mine)) : messages

  function post() {
    const text = draft.trim()
    if (!validMessage(text)) return
    void submit(
      async () => {
        const requestId = drafts.prepare(contact.id, text, randomUUID)
        return send(session, child.id, contact.id, text, requestId)
      },
      () => {
        drafts.confirmed(contact.id)
        setDraft('')
        setSent(true)
        refresh()
      },
      'Não foi possível confirmar o envio. Reenvie a mesma mensagem para verificar se ela chegou.',
    )
  }

  return (
    <>
      <View style={styles.panel}>
        <Text accessibilityRole="header" style={styles.title}>
          Para {contact.name}
        </Text>
        {change && (
          <Action
            label="Trocar profissional"
            variant="secondary"
            disabled={busy || !!draft.trim()}
            onPress={change}
          />
        )}
        <Text accessibilityRole="header" style={styles.title}>Diário de casa</Text>
        <Text style={styles.meta}>Escolha um tema ou escreva livremente. Ao enviar, o registro será compartilhado nesta conversa com {contact.name}. Evite dados de outras pessoas.</Text>
        {!draft && prompts.map(([title]) => (
          <Action key={title} label={title} disabled={busy} variant="secondary" onPress={() => edit(journalPrefix(title))} />
        ))}
        {prompt && <Text accessibilityLiveRegion="polite" style={styles.text}>{prompt[1]}</Text>}
        <Field
          label={`Mensagem sobre ${child.name}`}
          editable={!busy}
          maxLength={2000}
          multiline
          style={styles.composer}
          value={draft}
          onChangeText={edit}
        />
        {!!error && <QueryState state="error" message={error} />}
        {sent && <QueryState state="success" message={`Mensagem enviada para ${contact.name}.`} />}
        <Action
          label={error ? 'Reenviar mensagem' : 'Enviar mensagem'}
          disabled={!validMessage(draft)}
          busy={busy}
          onPress={post}
        />
      </View>
      <Text accessibilityRole="header" style={styles.title}>
        Conversa recente
      </Text>
      <Action variant="secondary" label={journal ? 'Toda a conversa' : 'Só meus registros do diário'} onPress={() => showJournal(!journal)} />
      {journal && !visible.length && <QueryState state="empty" message="Nenhum registro do diário nas mensagens recentes." />}
      {!journal && !messages.length && !sent && <QueryState state="empty" message="Ainda não há mensagens nesta conversa." />}
      {visible.map((message) => (
        <View key={message.id} style={styles.panel}>
          <Text style={styles.meta}>
            {message.senderId === mine ? 'Você' : contact.name} · {date(message.createdAt)}
          </Text>
          <Text selectable style={styles.text}>
            {message.text}
          </Text>
        </View>
      ))}
    </>
  )
}

function Messages(props: Props) {
  const { contacts } = props.data
  const [selected, select] = useState('')
  if (!contacts.length)
    return (
      <QueryState
        state="empty"
        message="Em Vínculos, convide um profissional para conversar sobre esta criança."
      />
    )
  const contact = contacts.length === 1 ? contacts[0] : contacts.find((item) => item.id === selected)
  if (!contact)
    return (
      <>
        <Text accessibilityRole="header" style={styles.title}>
          Com quem você quer conversar?
        </Text>
        {contacts.map((item) => (
          <Action key={item.id} label={item.name} variant="secondary" onPress={() => select(item.id)} />
        ))}
      </>
    )
  return (
    <Conversation
      key={contact.id}
      {...props}
      contact={contact}
      change={contacts.length > 1 ? () => select('') : undefined}
    />
  )
}

const roles = {
  pro: {
    label: 'Profissional',
    permission: 'Cada criança pode ter até cinco profissionais com licença ativa. Eles acompanham atividades, agendam atendimentos e registram suas próprias notas.',
  },
  tutor: {
    label: 'Responsável',
    permission: 'Poderá acompanhar atividades, confirmar horários e gerenciar vínculos.',
  },
  kid: { label: 'Criança', permission: 'Poderá jogar e registrar atividades pelo Kids.' },
}

function Links({ session, child, data, denied, refresh }: Props) {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<keyof typeof roles>('pro')
  const [code, setCode] = useState('')
  const [removal, setRemoval] = useState('')
  const [removed, setRemoved] = useState<{ id: string; previous: Child[] }>()
  const { submit, busy, error, reset } = useSubmission(denied)
  const target = data.contacts.find((person) => person.id === removal)
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())

  function createInvite() {
    if (!validEmail) return
    void submit(
      () => invite(session, child.id, email.trim(), role),
      setCode,
      'Não foi possível confirmar o convite. Confira o e-mail e a função antes de tentar de novo.',
    )
  }

  if (target)
    return (
      <View style={styles.panel}>
        <Text accessibilityRole="header" style={styles.title}>
          Encerrar vínculo com {target.name}?
        </Text>
        <Text style={styles.text}>
          O profissional perderá o acesso a {child.name}. As conversas e os relatórios compartilhados por ele
          deixarão de aparecer. Se for o último profissional com licença ativa, a família e a criança
          também perderão o acesso ao perfil. Para manter o acompanhamento, aguarde outro profissional
          aceitar o convite antes de encerrar este vínculo.
        </Text>
        {!!error && <QueryState state="error" message={error} />}
        <Action
          label="Manter vínculo"
          variant="secondary"
          disabled={busy}
          onPress={() => {
            setRemoval('')
            reset()
          }}
        />
        <Action
          label="Confirmar encerramento"
          busy={busy}
          onPress={() => {
            void submit(
              () => revoke(session, child.id, target.id),
              () => {
                setRemoved({ id: target.id, previous: data.contacts })
                setRemoval('')
                refresh()
              },
              'Não foi possível confirmar a alteração. Atualize os vínculos antes de tentar novamente.',
            )
          }}
        />
      </View>
    )

  if (code)
    return (
      <View style={styles.panel}>
        <Text accessibilityRole="header" style={styles.title}>
          Convite para {email.trim()}
        </Text>
        <Text style={styles.text}>
          {roles[role].label} · {child.name}
        </Text>
        <Text style={styles.text}>
          Copie o código e entregue apenas à pessoa convidada. Ele vale por 24 horas e só pode ser usado uma vez.
        </Text>
        <Text selectable style={styles.code}>
          {code}
        </Text>
        <Action
          label="Ocultar código"
          onPress={() => {
            setCode('')
            setEmail('')
          }}
        />
      </View>
    )

  const contacts =
    removed?.previous === data.contacts
      ? data.contacts.filter((person) => person.id !== removed.id)
      : data.contacts
  return (
    <>
      <Text accessibilityRole="header" style={styles.title}>
        Profissionais vinculados
      </Text>
      {!!removed && !contacts.some((person) => person.id === removed.id) && (
        <QueryState state="success" message="Vínculo encerrado." />
      )}
      {!contacts.length && <Text style={styles.text}>Ainda não há profissionais vinculados.</Text>}
      {contacts.length > 1 && <TeamSharing session={session} childId={child.id} denied={denied} />}
      {contacts.map((person) => (
        <Action
          key={person.id}
          label={`Encerrar vínculo com ${person.name}`}
          variant="secondary"
          disabled={busy}
          onPress={() => {
            setRemoval(person.id)
            reset()
          }}
        />
      ))}
      <View style={styles.panel}>
        <Text accessibilityRole="header" style={styles.title}>
          Convidar para acompanhar {child.name}
        </Text>
        <Text style={styles.text}>Escolha a função da conta que receberá o convite.</Text>
        {(Object.keys(roles) as (keyof typeof roles)[]).map((key) => (
          <Action
            key={key}
            label={roles[key].label + (role === key ? ' · selecionado' : '')}
            variant={role === key ? 'primary' : 'secondary'}
            disabled={busy}
            onPress={() => {
              setRole(key)
              reset()
            }}
          />
        ))}
        <Text style={styles.text}>{roles[role].permission}</Text>
        <Field
          label="E-mail da conta convidada"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          editable={!busy}
          maxLength={254}
          value={email}
          onChangeText={(value) => {
            setEmail(value)
            reset()
          }}
        />
        {!!error && <QueryState state="error" message={error} />}
        <Action label="Gerar código de convite" busy={busy} disabled={!validEmail} onPress={createInvite} />
      </View>
    </>
  )
}

export function Sharing(props: Props) {
  const Section = props.section === 'Orientações' ? Reports : props.section === 'Mensagens' ? Messages : Links
  return <Section key={JSON.stringify([props.session.user.id, props.child.id])} {...props} />
}

const styles = StyleSheet.create({
  panel: { backgroundColor: COLORS.TEXT_WHITE, padding: 16, gap: 12, borderRadius: 12 },
  title: { color: COLORS.BACKGROUND_BLUE, fontWeight: '700', fontSize: 19 },
  text: { color: COLORS.TEXT_BLACK, fontSize: 16, lineHeight: 24 },
  meta: { color: COLORS.BACKGROUND_BLUE, fontSize: 15, fontWeight: '600' },
  composer: { minHeight: 110, paddingVertical: 12, textAlignVertical: 'top' },
  code: { color: COLORS.BACKGROUND_BLUE, fontSize: 18, fontWeight: '700', letterSpacing: 1 },
})
