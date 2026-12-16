import {
  applyActionCode,
  checkActionCode,
  confirmPasswordReset,
  verifyPasswordResetCode,
} from 'firebase/auth'
import { CircleAlert, KeyRound, MailCheck } from 'lucide-react'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { authErrorMessage } from '../auth/errors'
import { Button } from '../components/Button'
import { Logo } from '../components/Logo'
import { PasswordField } from '../components/PasswordField'
import { auth } from '../lib/firebase'
import { passwordOk } from '../lib/password'

type State =
  | { step: 'loading' }
  | { step: 'reset'; email: string }
  | { step: 'resetDone' }
  | { step: 'verified' }
  | { step: 'recovered'; email: string }
  | { step: 'error'; text: string }

/**
 * Página dos links dos emails do Firebase Auth (/acao?mode=…&oobCode=…): criar palavra-passe
 * nova, confirmar o email e repor o email. Substitui a página genérica do Firebase para a
 * palavra-passe nova passar pelas mesmas regras do registo. Só fica em uso depois de, na
 * consola, se apontar o "URL de ação" dos modelos de email para https://caderneta-fc.web.app/acao.
 */
export function AcaoEmail() {
  const params = new URLSearchParams(window.location.search)
  const mode = params.get('mode')
  const code = params.get('oobCode') ?? ''
  const [state, setState] = useState<State>({ step: 'loading' })

  useEffect(() => {
    let alive = true
    const set = (s: State) => alive && setState(s)
    const fail = (err: unknown) => set({ step: 'error', text: authErrorMessage(err) })
    if (!code)
      set({ step: 'error', text: 'Este link não está completo. Abre-o outra vez do email.' })
    else if (mode === 'resetPassword')
      verifyPasswordResetCode(auth, code).then((email) => set({ step: 'reset', email }), fail)
    else if (mode === 'verifyEmail')
      applyActionCode(auth, code)
        .then(async () => {
          // Se a conta estiver aberta neste aparelho, a app vê logo o email confirmado.
          if (auth.currentUser) {
            await auth.currentUser.reload()
            await auth.currentUser.getIdToken(true)
          }
          set({ step: 'verified' })
        })
        .catch(fail)
    else if (mode === 'recoverEmail')
      checkActionCode(auth, code)
        .then(async (info) => {
          await applyActionCode(auth, code)
          set({ step: 'recovered', email: info.data.email ?? '' })
        })
        .catch(fail)
    else set({ step: 'error', text: 'Este link não é da Caderneta FC ou já não é válido.' })
    return () => {
      alive = false
    }
  }, [mode, code])

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 px-6 py-10">
      <Logo className="text-[36px]" />
      {state.step === 'loading' && (
        <p role="status" className="text-tx2">
          A abrir o link…
        </p>
      )}
      {state.step === 'reset' && (
        <NovaPalavraPasse
          email={state.email}
          onDone={() => setState({ step: 'resetDone' })}
          onSave={(pw) => confirmPasswordReset(auth, code, pw)}
        />
      )}
      {state.step === 'resetDone' && (
        <Done icon={<KeyRound size={30} />} title="Palavra-passe nova">
          Está guardada. Entra na app com o teu email e a palavra-passe nova.
        </Done>
      )}
      {state.step === 'verified' && (
        <Done icon={<MailCheck size={30} />} title="Email confirmado">
          Obrigado. Já podes continuar na app.
        </Done>
      )}
      {state.step === 'recovered' && (
        <Done icon={<MailCheck size={30} />} title="Email reposto">
          A conta voltou a usar <b className="text-tx">{state.email}</b>. Se não foste tu a mudá-lo,
          muda também a palavra-passe em &quot;Esqueci-me da palavra-passe&quot;.
        </Done>
      )}
      {state.step === 'error' && (
        <Done icon={<CircleAlert size={30} />} title="Link inválido" tone="error">
          {state.text}
        </Done>
      )}
    </main>
  )
}

function Done({
  icon,
  title,
  tone = 'ok',
  children,
}: {
  icon: ReactNode
  title: string
  tone?: 'ok' | 'error'
  children: ReactNode
}) {
  return (
    <>
      <span
        className={`grid size-16 place-items-center rounded-full ${tone === 'ok' ? 'bg-pri/15 text-pri' : 'bg-red/14 text-red'}`}
      >
        {icon}
      </span>
      <div>
        <h1 className="font-d text-[32px] leading-none font-bold uppercase">{title}</h1>
        <p className="mt-3 text-tx2">{children}</p>
      </div>
      <Button variant="pri" onClick={() => window.location.assign('/')}>
        Abrir a app
      </Button>
    </>
  )
}

function NovaPalavraPasse({
  email,
  onSave,
  onDone,
}: {
  email: string
  onSave: (pw: string) => Promise<void>
  onDone: () => void
}) {
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (!passwordOk(pw))
      return setError('A palavra-passe ainda não cumpre as regras: vê o que falta por baixo.')
    setBusy(true)
    try {
      await onSave(pw)
      onDone()
    } catch (err) {
      setError(authErrorMessage(err))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div>
        <h1 className="font-d text-[32px] leading-none font-bold uppercase">Palavra-passe nova</h1>
        <p className="mt-3 text-tx2">
          Para a conta <b className="text-tx">{email}</b>.
        </p>
      </div>
      {error && (
        <p role="alert" className="rounded border border-red/35 bg-red/10 p-3 text-[13px] text-red">
          {error}
        </p>
      )}
      <input type="email" autoComplete="username" value={email} readOnly hidden />
      <PasswordField
        label="Palavra-passe nova"
        autoComplete="new-password"
        required
        autoFocus
        value={pw}
        onChange={(e) => setPw(e.target.value)}
        rules
        personal={[email]}
      />
      <Button type="submit" variant="pri" disabled={busy}>
        {busy ? 'A guardar…' : 'Guardar'}
      </Button>
    </form>
  )
}
