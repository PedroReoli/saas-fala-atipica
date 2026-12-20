import { forwardRef, useState, type ReactNode } from 'react'
import {
  KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View,
  type TextInputProps,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ArrowLeft, CheckCircle, CircleAlert, WifiOff } from 'lucide-react-native'
import { COLORS } from '../constants/colors'
import { styles } from './styles'

export function Screen({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

type HeaderProps = { title: string; subtitle?: string; onBack?: () => void }

export function Header({ title, subtitle, onBack }: HeaderProps) {
  return (
    <View style={styles.heading}>
      {onBack && (
        <View style={styles.back}>
          <Action label="Voltar" variant="secondary" onPress={onBack}
            icon={<ArrowLeft size={20} color={COLORS.BACKGROUND_BLUE} />} />
        </View>
      )}
      <View style={styles.accent} />
      <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
    </View>
  )
}

type ActionProps = {
  label: string
  onPress: () => void
  variant?: 'primary' | 'secondary'
  disabled?: boolean
  busy?: boolean
  hint?: string
  icon?: ReactNode
}

export function Action({ label, onPress, variant = 'primary', disabled = false, busy = false, hint, icon }: ActionProps) {
  const [focused, setFocused] = useState(false)
  const secondary = variant === 'secondary'
  const blocked = disabled || busy
  const text = busy ? 'Aguarde…' : label
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={busy ? label + '. Aguarde.' : label}
      accessibilityHint={hint}
      accessibilityState={{ disabled: blocked, busy }}
      disabled={blocked}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.action, secondary && styles.secondary, pressed && styles.pressed,
        blocked && styles.disabled, focused && styles.focus,
      ]}
    >
      {!busy && icon && <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{icon}</View>}
      <Text style={[styles.actionText, (secondary || blocked) && styles.dark]}>{text}</Text>
    </Pressable>
  )
}

type FieldProps = TextInputProps & { label: string; error?: string }

export const Field = forwardRef<TextInput, FieldProps>(function Field(
  { label, error, style, onFocus, onBlur, accessibilityHint, ...props }, ref,
) {
  const [focused, setFocused] = useState(false)
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        ref={ref}
        placeholderTextColor={COLORS.TEXT_BLACK}
        {...props}
        accessibilityLabel={props.accessibilityLabel ?? label}
        accessibilityHint={error || accessibilityHint}
        onFocus={event => { setFocused(true); onFocus?.(event) }}
        onBlur={event => { setFocused(false); onBlur?.(event) }}
        style={[styles.input, style, !!error && styles.invalid, focused && styles.focus]}
      />
      {!!error && <Text accessibilityRole="alert" style={styles.message}>{error}</Text>}
    </View>
  )
})

const messages = {
  loading: 'Carregando…',
  empty: 'Ainda não há atividades.',
  offline: 'Sem conexão. Verifique sua internet.',
  error: 'Não foi possível carregar as informações.',
  denied: 'Você não tem acesso a estas informações.',
  success: 'Tudo certo!',
}

type QueryStateProps = { state: keyof typeof messages; message?: string; onRetry?: () => void }

export function QueryState({ state, message, onRetry }: QueryStateProps) {
  const failed = state === 'error' || state === 'offline' || state === 'denied'
  const Icon = state === 'offline' ? WifiOff : failed ? CircleAlert : state === 'success' ? CheckCircle : null
  return (
    <View style={styles.status}>
      <View style={styles.row}>
        {Icon && <Icon accessible={false} size={24} color={COLORS.BACKGROUND_BLUE} />}
        <Text
          accessibilityRole={failed ? 'alert' : 'text'}
          accessibilityLiveRegion={failed ? 'assertive' : 'polite'}
          style={styles.message}
        >
          {message || messages[state]}
        </Text>
      </View>
      {onRetry && failed && <Action label="Tentar novamente" onPress={onRetry} variant="secondary" />}
    </View>
  )
}
