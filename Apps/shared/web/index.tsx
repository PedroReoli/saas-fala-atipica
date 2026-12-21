import { cloneElement, useId, useLayoutEffect, useRef } from 'react'
import type { ComponentPropsWithoutRef, ReactElement, ReactNode } from 'react'

type ButtonProps = ComponentPropsWithoutRef<'button'> & {
  variant?: 'primary' | 'secondary' | 'danger'
  busy?: boolean
}

export function Button({
  variant = 'primary', busy = false, disabled, type = 'button', className = '', children, ...props
}: ButtonProps) {
  return (
    <button {...props} type={type} disabled={busy || disabled} aria-busy={busy || undefined}
      className={`fa-button fa-button--${variant} ${className}`}>
      {children}{busy && <span>…</span>}
    </button>
  )
}

type Control = Pick<ComponentPropsWithoutRef<'input'>,
  'id' | 'className' | 'aria-describedby' | 'aria-invalid' | 'required'>

type FieldProps = {
  label: string
  hint?: string
  error?: string
  children: ReactElement<Control, 'input' | 'textarea' | 'select'>
}

export function Field({ label, hint, error, children }: FieldProps) {
  const uid = useId()
  const input = children.props
  const id = input.id ?? uid
  const description = [input['aria-describedby'], hint && uid + '-hint', error && uid + '-error']
    .filter(Boolean).join(' ')
  return (
    <div className="fa-field">
      <label htmlFor={id}>{label}{input.required && <span aria-hidden="true"> *</span>}</label>
      {hint && <span className="fa-hint" id={uid + '-hint'}>{hint}</span>}
      {cloneElement(children, {
        id,
        className: 'fa-control ' + (input.className ?? ''),
        'aria-describedby': description || undefined,
        'aria-invalid': error ? true : input['aria-invalid'],
      })}
      {error && <span className="fa-error" id={uid + '-error'} role="alert">{error}</span>}
    </div>
  )
}

const messages = {
  loading: 'Carregando…',
  empty: 'Ainda não há registros.',
  offline: 'Sem conexão. Verifique a rede e tente novamente.',
  error: 'Não foi possível concluir a operação.',
  denied: 'Você não tem acesso a este registro.',
  success: 'Operação concluída.',
  info: 'Informação',
}

type NoticeProps = {
  state: keyof typeof messages
  children?: ReactNode
  onRetry?: () => void
}

export function Notice({ state, children, onRetry }: NoticeProps) {
  const urgent = ['error', 'offline', 'denied'].includes(state)
  return (
    <div className={`fa-notice fa-notice--${state}`}>
      <div role={urgent ? 'alert' : 'status'} aria-atomic="true">
        {children ?? messages[state]}
      </div>
      {onRetry && <Button variant="secondary" onClick={onRetry}>Tentar novamente</Button>}
    </div>
  )
}

type DialogProps = {
  open: boolean
  title: string
  children: ReactNode
  onClose: () => void
}

export function Dialog({ open, title, children, onClose }: DialogProps) {
  const titleId = useId()
  const ref = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    const dialog = ref.current
    if (!open || !dialog) return
    const trigger = document.activeElement
    dialog.showModal()
    return () => {
      dialog.close()
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true })
    }
  }, [open])

  return (
    <dialog className="fa-dialog" ref={ref} aria-labelledby={titleId}
      onCancel={event => { event.preventDefault(); onClose() }}
      onClose={event => { if (open && !event.currentTarget.open) onClose() }}>
      <header className="fa-dialog-heading">
        <h2 id={titleId}>{title}</h2>
        <Button variant="secondary" onClick={onClose}>Fechar</Button>
      </header>
      {open && children}
    </dialog>
  )
}

export function AuthenticatorField() {
  return (
    <Field label="Código do autenticador" hint="Obrigatório em produção para profissionais e gestores. No primeiro acesso ou se perder o aparelho, peça a configuração à administração.">
      <input name="otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}"
        maxLength={6} placeholder="6 dígitos" />
    </Field>
  )
}
