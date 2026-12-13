import { ChevronDown, Cloud, CloudOff, RefreshCw } from 'lucide-react'
import { Link } from 'react-router'
import { useUserData } from '../data/context'
import { albumBadge } from '../lib/album'
import { useAppStatus } from '../lib/status'
import { useOnline } from './useOnline'

export function Header() {
  const online = useOnline()
  const { album, loading } = useUserData()
  const { pending } = useAppStatus()
  return (
    <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-3 px-4 pt-[env(safe-area-inset-top)] before:absolute before:inset-y-0 before:-inset-x-[100vw] before:-z-10 before:bg-bg/95 before:content-[''] sm:px-6">
      <Link
        to="/cadernetas"
        className="flex h-9 min-w-0 items-center gap-2 rounded-full border border-line bg-s1 pr-3 pl-1.5 font-d text-[17px] font-semibold uppercase"
      >
        {album && (
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-pri text-[12px] font-bold text-on-pri">
            {albumBadge(album)}
          </span>
        )}
        <span className={`truncate ${album ? '' : 'pl-2.5'}`}>
          {album ? album.name : loading ? '…' : 'Escolher caderneta'}
        </span>
        {album && <span className="sr-only">, mudar de caderneta</span>}
        <ChevronDown size={16} className="shrink-0 text-tx2" />
      </Link>
      <span
        role="status"
        className={`flex shrink-0 items-center gap-1.5 text-[12px] font-semibold ${online ? 'text-tx2' : 'text-amber'}`}
        title={
          !online
            ? 'Sem rede: o que registares fica guardado neste aparelho e sincroniza depois'
            : pending
              ? 'A enviar as alterações para a nuvem'
              : 'Tudo guardado na nuvem'
        }
      >
        {!online ? (
          <CloudOff size={16} aria-hidden />
        ) : pending ? (
          <RefreshCw size={16} aria-hidden className="animate-spin motion-reduce:animate-none" />
        ) : (
          <Cloud size={16} aria-hidden />
        )}
        {!online
          ? pending
            ? 'Offline · por sincronizar'
            : 'Offline'
          : pending
            ? 'A sincronizar'
            : 'Sincronizado'}
      </span>
    </header>
  )
}
