import { MailCheck } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../auth/context'
import { authErrorMessage } from '../auth/errors'
import { Button } from '../components/Button'
import { SENDER } from '../lib/contact'

/** Conta de email/palavra-passe criada mas com o email por confirmar. */
export function ConfirmarEmail() {
  const { user, resendVerification, checkVerified, signOut } = useAuth()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)

  async function check() {
    setBusy(true)
    setMsg(null)
    try {
      const ok = await checkVerified()
      if (!ok)
        setMsg({
          tone: 'error',
          text: 'Ainda não está confirmado. Abre o link do email e depois toca outra vez.',
        })
    } catch (err) {
      setMsg({ tone: 'error', text: authErrorMessage(err) })
    } finally {
      setBusy(false)
    }
  }

  async function resend() {
    setBusy(true)
    setMsg(null)
    try {
      await resendVerification()
      setMsg({ tone: 'ok', text: 'Email reenviado. Se não aparecer, vê o spam ou as promoções.' })
    } catch (err) {
      setMsg({ tone: 'error', text: authErrorMessage(err) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 px-6">
      <span className="grid size-16 place-items-center rounded-full bg-pri/15 text-pri">
        <MailCheck size={30} />
      </span>
      <div>
        <h1 className="font-d text-[32px] leading-none font-bold uppercase">
          Confirma o teu email
        </h1>
        <p className="mt-3 text-tx2">
          Enviámos um link para <b className="text-tx">{user?.email}</b>. Abre-o para confirmar que
          o email é teu e depois volta aqui.
        </p>
        <p className="mt-2 text-[13px] text-tx3">
          Vem de {SENDER}. Se não estiver na caixa de entrada, vê o spam ou as promoções.
        </p>
      </div>
      {msg && (
        <p
          role="status"
          className={`rounded border p-3 text-[13px] ${msg.tone === 'ok' ? 'border-pri/35 bg-pri/10 text-tx' : 'border-red/35 bg-red/10 text-red'}`}
        >
          {msg.text}
        </p>
      )}
      <div className="flex flex-col gap-3">
        <Button variant="pri" onClick={check} disabled={busy}>
          Já confirmei
        </Button>
        <Button onClick={resend} disabled={busy}>
          Reenviar email
        </Button>
        <Button variant="ghost" onClick={signOut}>
          Usar outra conta
        </Button>
      </div>
    </main>
  )
}
