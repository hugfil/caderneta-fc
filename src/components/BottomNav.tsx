import { ArrowLeftRight, BookOpen, House, Plus, UserRound, type LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router'
import { useTrades } from '../data/tradesContext'
import { usePendingRequests } from '../data/usePendingRequests'

const tabs: { to: string; label: string; icon: LucideIcon }[] = [
  { to: '/', label: 'Início', icon: House },
  { to: '/caderneta', label: 'Caderneta', icon: BookOpen },
  { to: '/trocas', label: 'Trocas', icon: ArrowLeftRight },
  { to: '/perfil', label: 'Perfil', icon: UserRound },
]

function Tab({ to, label, icon: Icon, badge = 0 }: (typeof tabs)[number] & { badge?: number }) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        `flex h-[52px] flex-col items-center justify-center gap-0.5 text-[11px] sm:h-16 sm:w-full ${isActive ? 'font-bold text-pri' : 'font-semibold text-tx2 hover:text-tx'}`
      }
    >
      {({ isActive }) => (
        <>
          {/* Ativo: pastilha verde atrás do ícone, ícone mais grosso e rótulo em negrito
              (o estado não depende só da cor). */}
          <span
            className={`relative grid h-8 w-14 place-items-center rounded-full ${isActive ? 'bg-pri/15' : ''}`}
          >
            <Icon size={22} strokeWidth={isActive ? 2.6 : 2} aria-hidden />
            {badge > 0 && (
              <span
                aria-label={`${badge} por responder`}
                className="absolute -top-1 right-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[11px] font-bold text-on-gold"
              >
                {badge}
              </span>
            )}
          </span>
          {label}
        </>
      )}
    </NavLink>
  )
}

export function BottomNav() {
  const { needsMeCount } = useTrades()
  const requests = usePendingRequests()
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 items-center border-t border-line bg-bg/95 px-2 pt-1.5 pb-[max(env(safe-area-inset-bottom),12px)] sm:inset-y-0 sm:right-auto sm:flex sm:w-24 sm:flex-col sm:justify-start sm:gap-2 sm:border-t-0 sm:border-r sm:px-3 sm:pt-[max(env(safe-area-inset-top),20px)]"
    >
      <Tab {...tabs[0]} />
      <Tab {...tabs[1]} />
      <NavLink
        to="/registo"
        aria-label="Registar saqueta"
        title="Registar saqueta"
        className="mx-auto -mt-6 flex flex-col items-center gap-1 sm:order-first sm:mt-0 sm:mb-4"
      >
        <span className="grid size-14 place-items-center rounded-[18px] bg-pri text-on-pri shadow-[0_8px_24px_-6px_var(--color-glow),0_0_0_4px_var(--color-bg)]">
          <Plus size={26} strokeWidth={2.6} aria-hidden />
        </span>
        <span aria-hidden className="hidden text-[11px] font-semibold text-tx2 sm:block">
          Saqueta
        </span>
      </NavLink>
      <Tab {...tabs[2]} badge={needsMeCount} />
      <Tab {...tabs[3]} badge={requests} />
    </nav>
  )
}
