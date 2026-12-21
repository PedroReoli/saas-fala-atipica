import { useState } from 'react'
import { Text, View } from 'react-native'
import { Action, Field, QueryState } from '../ui'
import { authorizeTransfer, cancelTransfer, continuity, type ContinuityProfile } from './api'
import type { Session } from './types'

type Choice = { profile: ContinuityProfile; outgoing: string | null }

export function Continuity({ session, done }: { session: Session; done: () => void }) {
  const [profiles, setProfiles] = useState<ContinuityProfile[]>()
  const [choice, setChoice] = useState<Choice>()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function run(action: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (cause) {
      setProfiles(undefined)
      setChoice(undefined)
      setCode('')
      setEmail('')
      setConfirming(false)
      setError((cause instanceof Error ? cause.message : 'Não houve confirmação.') +
        ' Confira a equipe e o e-mail do profissional licenciado antes de repetir.')
    } finally {
      setBusy(false)
    }
  }
  function choose(value?: Choice) {
    setChoice(value)
    setEmail('')
    setConfirming(false)
  }
  async function load() {
    setProfiles(await continuity(session))
  }

  if (!profiles) return (
    <>
      {!!error && <QueryState state="error" message={error} />}
      <Action variant="secondary" label="Trocar ou recuperar profissional" busy={busy} onPress={() => run(load)} />
    </>
  )
  return (
    <View style={{ gap: 12 }}>
      <Text accessibilityRole="header" style={{ color: '#054776', fontSize: 20, fontWeight: 'bold' }}>
        Continuidade do acompanhamento
      </Text>
      {code ? (
        <>
          <Text>Entregue o código somente ao novo profissional por um canal privado. No PRO, ele deve escolher Aceitar convite em até 24 horas.</Text>
          <Text selectable style={{ fontSize: 17, color: '#054776' }}>{code}</Text>
          <Text>O código não poderá ser consultado de novo. Se precisar, cancele a troca e gere outro.</Text>
        </>
      ) : choice ? (
        <>
          <Text>Perfil de {choice.profile.name}</Text>
          {choice.outgoing && <Text>Saída de {choice.profile.team.find(p => p.id === choice.outgoing)?.name}</Text>}
          <Field label="E-mail do novo profissional" value={email} onChangeText={setEmail}
            editable={!busy && !confirming} autoCapitalize="none" autoCorrect={false} inputMode="email" />
          {confirming ? (
            <>
              <Text>Ao aceitar, o novo profissional terá acesso às atividades e ao plano compartilhado. As notas privadas continuam com cada autor.</Text>
              {choice.outgoing && <Text>O vínculo anterior termina no aceite. Os horários planejados com esse profissional serão cancelados.</Text>}
              <Action label="Autorizo a troca e quero gerar o código" busy={busy} onPress={() => run(async () => {
                const result = await authorizeTransfer(session, choice.profile.id, choice.outgoing, email)
                setCode(result.code)
                choose()
              })} />
            </>
          ) : (
            <Action label="Revisar troca" disabled={!/^[^\s@]+@[^\s@]+$/.test(email.trim())}
              onPress={() => setConfirming(true)} />
          )}
          <Action label="Voltar à equipe" variant="secondary" disabled={busy} onPress={() => choose()} />
        </>
      ) : (
        <>
          <Text>Escolha quem vai sair. A troca só acontece quando o novo profissional aceita. Alterações nos vínculos cancelam o pedido.</Text>
          {!profiles.length && <Text>Não há perfis vinculados a esta conta.</Text>}
          {profiles.map(profile => (
            <View key={profile.id} style={{ gap: 8 }}>
              <Text accessibilityRole="header" style={{ fontWeight: 'bold' }}>{profile.name}</Text>
              {profile.pending ? (
                <>
                  <Text>Troca pendente até {new Date(profile.pending.expiresAt).toLocaleString('pt-BR')}.</Text>
                  <Action label="Cancelar troca pendente" disabled={busy} variant="secondary"
                    onPress={() => run(async () => {
                      if (profile.pending) await cancelTransfer(session, profile.id, profile.pending.requestId)
                      await load()
                    })} />
                </>
              ) : profile.team.length ? profile.team.map(person => (
                <Action key={person.id} variant="secondary" disabled={busy}
                  label={'Substituir ' + person.name + (person.active ? '' : ' · indisponível')}
                  onPress={() => choose({ profile, outgoing: person.id })} />
              )) : (
                <Action label="Convidar novo profissional" disabled={busy} onPress={() => choose({ profile, outgoing: null })} />
              )}
            </View>
          ))}
        </>
      )}
      <Action label="Fechar e atualizar perfis" variant="secondary" disabled={busy} onPress={done} />
    </View>
  )
}
