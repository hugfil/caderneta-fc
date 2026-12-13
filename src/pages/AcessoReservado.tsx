import { Check, Copy, ShieldAlert } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../auth/context'
import { Button } from '../components/Button'

export function AcessoReservado() {
  const { user, signOut } = useAuth()
  const [copied, setCopied] = useState(false)
  const email = user?.email ?? ''

  async function copy() {
    await navigator.clipboard.writeText(email)
    setCopied(true)
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 px-6">
      <span className="grid size-16 place-items-center rounded-full bg-amber/15 text-amber">
        <ShieldAlert size={30} />
      </span>
      <div>
        <h1 className="font-d text-[32px] leading-none font-bold uppercase">Acesso reservado</h1>
        <p className="mt-3 text-tx2">
          A Caderneta FC é só para convidados. Envia o teu email a quem gere a app para te adicionar
          à lista.
        </p>
      </div>
      <div className="flex items-center gap-3 rounded-lg border border-line bg-s1 p-3">
        <span className="min-w-0 flex-1 truncate font-semibold">{email}</span>
        <button
          type="button"
          onClick={copy}
          className="flex h-9 items-center gap-1.5 rounded-sm bg-s2 px-3 text-[12px] font-bold text-tx2"
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? 'Copiado' : 'Copiar'}
        </button>
      </div>
      <Button onClick={signOut}>Usar outra conta</Button>
    </main>
  )
}
