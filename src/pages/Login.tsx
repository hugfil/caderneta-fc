import { FirebaseError } from 'firebase/app'
import { Lock } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../auth/context'
import { Button } from '../components/Button'
import { Logo } from '../components/Logo'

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

export function Login() {
  const { signInWithGoogle } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onGoogle() {
    setBusy(true)
    setError(null)
    try {
      await signInWithGoogle()
    } catch (err) {
      const code = err instanceof FirebaseError ? err.code : ''
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setError('Não foi possível entrar. Tenta outra vez.')
        console.error(err)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-sm flex-col justify-between bg-[radial-gradient(120%_50%_at_50%_0%,rgba(0,245,155,.12),transparent)] px-6 pt-24 pb-10">
      <div>
        <Logo className="text-[44px]" />
        <p className="mt-3 text-[15px] text-tx2">
          A tua caderneta de cromos de futebol: o que tens, o que falta e o que podes trocar.
        </p>
      </div>
      <div className="flex flex-col gap-4">
        {error && (
          <p
            role="alert"
            className="rounded border border-red/35 bg-red/10 p-3 text-[13px] text-red"
          >
            {error}
          </p>
        )}
        <Button variant="pri" onClick={onGoogle} disabled={busy}>
          <span className="grid size-7 place-items-center rounded-full bg-white">
            <GoogleIcon />
          </span>
          {busy ? 'A entrar…' : 'Entrar com Google'}
        </Button>
        <p className="flex items-center justify-center gap-1.5 text-[12px] text-tx3">
          <Lock size={14} /> Acesso só por convite
        </p>
      </div>
    </div>
  )
}
