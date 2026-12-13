import { X } from 'lucide-react'
import { Link } from 'react-router'

/** Registo rápido de saquetas: "modo foco", sem barra inferior. */
export function Registo() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-4 pt-[env(safe-area-inset-top)]">
      <header className="flex h-14 items-center justify-between">
        <h1 className="font-d text-[26px] font-bold uppercase">Registar saqueta</h1>
        <Link
          to="/"
          aria-label="Fechar"
          className="grid size-11 place-items-center rounded-full bg-s1 text-tx2"
        >
          <X size={22} />
        </Link>
      </header>
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center text-tx2">
        <p className="max-w-xs">
          Teclado numérico grande para registar os cromos de cada saqueta em segundos.
        </p>
        <span className="rounded-full bg-s2 px-3 py-1 text-[11px] font-bold tracking-wider text-tx3 uppercase">
          Fase 2
        </span>
      </div>
    </div>
  )
}
