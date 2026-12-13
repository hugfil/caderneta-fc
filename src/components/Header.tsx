import { ChevronDown, Cloud, CloudOff } from 'lucide-react'
import { useOnline } from './useOnline'

export function Header() {
  const online = useOnline()
  return (
    <header className="sticky top-0 z-10 flex h-14 items-center justify-between bg-bg/95 px-4 pt-[env(safe-area-inset-top)]">
      {/* Seletor de caderneta: ganha vida na Fase 1/3 */}
      <button
        type="button"
        className="flex h-9 items-center gap-1 rounded-full border border-line bg-s1 pr-3 pl-4 font-d text-[17px] font-semibold uppercase"
      >
        Sem caderneta
        <ChevronDown size={16} className="text-tx2" />
      </button>
      <span
        className={`flex items-center gap-1.5 text-[12px] font-semibold ${online ? 'text-tx3' : 'text-amber'}`}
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
