import { KeyRound, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/context'
import { hasWeakPassword } from '../lib/password'

const HIDE_KEY = 'cfc-weak-password-later'

/**
 * Aviso no Início para quem entrou com uma palavra-passe antiga que já não passava nas regras
 * novas. Não bloqueia nada: leva ao Perfil para a mudar, e "fechar" esconde-o até à próxima
 * vez que a app abrir.
 */
export function WeakPasswordNotice() {
  const { user } = useAuth()
  const [hidden, setHidden] = useState(() => {
    try {
      return sessionStorage.getItem(HIDE_KEY) === '1'
    } catch {
      return false
    }
  })
  if (hidden || !hasWeakPassword(user?.uid)) return null

  function later() {
    try {
      sessionStorage.setItem(HIDE_KEY, '1')
    } catch {
      // sem armazenamento: só esconde agora
    }
    setHidden(true)
  }

  return (
    <div className="flex items-start gap-2.5 rounded border border-amber/35 bg-amber/10 p-3 text-[13px] text-tx">
      <KeyRound size={18} className="mt-0.5 shrink-0 text-amber" aria-hidden />
      <p className="min-w-0 flex-1">
        A tua palavra-passe é fraca.{' '}
        <Link to="/perfil?mudar=palavra-passe" className="font-bold text-tx underline">
          Mudar agora
        </Link>
      </p>
      <button
        type="button"
        onClick={later}
        aria-label="Lembrar mais tarde"
        className="-m-2 grid size-10 shrink-0 place-items-center text-tx2"
      >
        <X size={16} aria-hidden />
      </button>
    </div>
  )
}
