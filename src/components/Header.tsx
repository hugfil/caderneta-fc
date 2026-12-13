import { ChevronDown, Cloud, CloudOff } from 'lucide-react'
import { Link } from 'react-router'
import { useUserData } from '../data/context'
import { albumBadge } from '../lib/album'
import { useOnline } from './useOnline'

export function Header() {
  const online = useOnline()
  const { album, loading } = useUserData()
  return (
    <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-3 bg-bg/95 px-4 pt-[env(safe-area-inset-top)]">
      <Link
        to="/cadernetas"
        aria-label="Escolher caderneta"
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
        <ChevronDown size={16} className="shrink-0 text-tx2" />
      </Link>
      <span
        className={`flex shrink-0 items-center gap-1.5 text-[12px] font-semibold ${online ? 'text-tx3' : 'text-amber'}`}
        title={
          online ? 'Sincronizado' : 'Sem rede: as alterações ficam guardadas e sincronizam depois'
        }
      >
        {online ? <Cloud size={16} /> : <CloudOff size={16} />}
        {online ? 'Sincronizado' : 'Offline'}
      </span>
    </header>
  )
}
