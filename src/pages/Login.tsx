import { ArrowLeftRight, ListChecks, Lock, Mail, PackageOpen } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useAuth } from '../auth/context'
import { authErrorMessage, isPopupClosed } from '../auth/errors'
import { Button } from '../components/Button'
import { CONTACT_EMAIL, SENDER, contactHref } from '../lib/contact'
import { LoginArt } from '../components/LoginArt'
import { Logo } from '../components/Logo'
import { PasswordField } from '../components/PasswordField'
import { Field } from '../components/ui'
import { passwordOk } from '../lib/password'

type Mode = 'start' | 'signin' | 'signup' | 'reset'

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 3 14.7 2 12 2 6.5 2 2 6.5 2 12s4.5 10 10 10c5.8 0 9.6-4 9.6-9.8 0-.7-.1-1.2-.2-1.7H12z"
      />
    </svg>
  )
}

const FEATURES = [
  { icon: PackageOpen, text: 'Regista as saquetas em segundos' },
  { icon: ListChecks, text: 'Vê os cromos em falta, equipa a equipa' },
  { icon: ArrowLeftRight, text: 'Troca os repetidos com amigos' },
]

export function Login() {
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, resetPassword } = useAuth()
  const [mode, setMode] = useState<Mode>('start')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  function go(m: Mode) {
    setMode(m)
    setError(null)
    setInfo(null)
  }

  async function run(fn: () => Promise<void>) {
    setBusy(true)
    setError(null)
    setInfo(null)
    try {
      await fn()
    } catch (err) {
      if (!isPopupClosed(err)) {
        setError(authErrorMessage(err))
        console.error(err)
      }
    } finally {
      setBusy(false)
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (mode === 'signin') run(() => signInWithEmail(email, password))
    else if (mode === 'signup') {
      if (!passwordOk(password)) {
        setInfo(null)
        setError('A palavra-passe ainda não cumpre as regras: vê o que falta por baixo do campo.')
        return
      }
      run(() => signUpWithEmail(name, email, password))
    } else if (mode === 'reset')
      run(async () => {
        await resetPassword(email)
        setInfo(
          `Se existir uma conta com ${email.trim()}, vais receber um email de ${SENDER} para criar uma palavra-passe nova. Vê também o spam.`,
        )
      })
  }

  const title = {
    signin: 'Entrar com email',
    signup: 'Criar conta',
    reset: 'Recuperar palavra-passe',
  }

  return (
    // O holofote vai a toda a largura do ecrã; só o conteúdo fica numa coluna estreita.
    <main className="min-h-dvh bg-[radial-gradient(120%_50%_at_50%_0%,color-mix(in_srgb,var(--color-pri)_12%,transparent),transparent)]">
      <div className="mx-auto flex min-h-dvh max-w-sm flex-col justify-between px-6 pt-14 pb-8 [@media(max-height:640px)]:pt-8">
        <div>
          {mode === 'start' ? (
            <h1>
              <Logo className="text-[44px]" />
            </h1>
          ) : (
            <Logo className="text-[44px]" />
          )}
          <p className="mt-3 text-[15px] text-tx2">
            A tua caderneta de cromos de futebol: o que tens, o que falta e o que podes trocar.
          </p>
        </div>

        {/* Só no ecrã inicial: nos formulários de email o teclado precisa do espaço. */}
        {mode === 'start' && (
          <div className="my-8 flex flex-col gap-7 [@media(max-height:640px)]:my-5 [@media(max-height:640px)]:gap-4">
            <LoginArt className="[@media(max-height:640px)]:hidden" />
            <ul className="flex flex-col gap-3 text-[14px]">
              {FEATURES.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-pri/12 text-pri">
                    <Icon size={18} aria-hidden />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className={`flex flex-col gap-4 ${mode === 'start' ? '' : 'mt-10'}`}>
          {error && (
            <p
              role="alert"
              className="rounded border border-red/35 bg-red/10 p-3 text-[13px] text-red"
            >
              {error}
            </p>
          )}
          {info && (
            <p
              role="status"
              className="rounded border border-pri/35 bg-pri/10 p-3 text-[13px] text-tx"
            >
              {info}
            </p>
          )}

          {mode === 'start' ? (
            <>
              <Button variant="pri" onClick={() => run(signInWithGoogle)} disabled={busy}>
                <span className="grid size-7 place-items-center rounded-full bg-white">
                  <GoogleIcon />
                </span>
                {busy ? 'A entrar…' : 'Entrar com Google'}
              </Button>
              <Button onClick={() => go('signin')}>
                <Mail size={18} /> Entrar com email
              </Button>
            </>
          ) : (
            <form onSubmit={onSubmit} className="flex flex-col gap-3">
              <h1 className="font-d text-[26px] leading-none font-bold uppercase">{title[mode]}</h1>
              {mode === 'signup' && (
                <Field
                  label="Nome"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Como te chamam"
                />
              )}
              <Field
                label="Email"
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="o-teu-email@exemplo.pt"
              />
              {mode !== 'reset' && (
                <PasswordField
                  label="Palavra-passe"
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  rules={mode === 'signup'}
                  personal={[email, name]}
                />
              )}
              {mode === 'signup' && (
                <p className="text-[12px] text-tx2">
                  Sem convite, a conta fica à espera: depois de confirmares o email, pedes acesso e
                  quem gere a app aprova.
                </p>
              )}
              <Button type="submit" variant="pri" disabled={busy}>
                {busy
                  ? 'Um momento…'
                  : mode === 'signin'
                    ? 'Entrar'
                    : mode === 'signup'
                      ? 'Criar conta'
                      : 'Enviar email'}
              </Button>
              <div className="flex flex-col items-center gap-2 text-[13px]">
                {mode === 'signin' && (
                  <>
                    <button
                      type="button"
                      className="font-bold text-pri"
                      onClick={() => go('reset')}
                    >
                      Esqueci-me da palavra-passe
                    </button>
                    <button type="button" className="text-tx2" onClick={() => go('signup')}>
                      Ainda não tens conta? <b className="text-tx">Criar conta</b>
                    </button>
                  </>
                )}
                {mode !== 'signin' && (
                  <button type="button" className="text-tx2" onClick={() => go('signin')}>
                    Já tens conta? <b className="text-tx">Entrar</b>
                  </button>
                )}
                <button type="button" className="text-tx3" onClick={() => go('start')}>
                  Voltar
                </button>
              </div>
            </form>
          )}

          <div className="text-center text-[12px] text-tx3">
            <p className="flex items-center justify-center gap-1.5 font-semibold text-tx2">
              <Lock size={14} aria-hidden /> Acesso só por convite
            </p>
            {mode === 'start' && <p className="mt-0.5">Pede o convite a quem gere a app.</p>}
          </div>
        </div>

        <footer className="mt-8 text-center text-[11px] leading-snug text-tx3">
          <p>
            Dúvidas?{' '}
            <a
              href={contactHref('Caderneta FC · Dúvida')}
              className="font-semibold text-tx2 underline"
            >
              {CONTACT_EMAIL}
            </a>
          </p>
          <p className="mt-1.5">© 2026 Hugo Gonçalves</p>
          <p>Todos os direitos reservados.</p>
        </footer>
      </div>
    </main>
  )
}
