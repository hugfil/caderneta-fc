import { ArrowLeftRight, BookOpen, House, Plus, UserRound, type LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router'
import { useTrades } from '../data/tradesContext'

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
        `flex h-[52px] flex-col items-center justify-center gap-1 rounded text-[11px] font-semibold md:h-16 md:w-full ${isActive ? 'text-pri md:bg-pri/10' : 'text-tx2 hover:text-tx'}`
      }
    >
      {({ isActive }) => (
        <>
          <span className="relative">
            <Icon size={22} strokeWidth={isActive ? 2.4 : 2} aria-hidden />
            {badge > 0 && (
              <span
                aria-label={`${badge} por responder`}
                className="absolute -top-1.5 -right-2.5 grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] font-bold text-bg"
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
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 items-center border-t border-line bg-bg/95 px-2 pt-1.5 pb-[max(env(safe-area-inset-bottom),12px)] md:inset-y-0 md:right-auto md:flex md:w-24 md:flex-col md:justify-start md:gap-2 md:border-t-0 md:border-r md:px-3 md:pt-[max(env(safe-area-inset-top),20px)]"
    >
      <Tab {...tabs[0]} />
      <Tab {...tabs[1]} />
      <NavLink
        to="/registo"
        aria-label="Registar saqueta"
        title="Registar saqueta"
        className="mx-auto -mt-6 grid size-14 place-items-center rounded-[18px] bg-pri text-on-pri shadow-[0_8px_24px_-6px_rgba(0,245,155,.55),0_0_0_4px_var(--color-bg)] md:order-first md:mt-0 md:mb-4"
      >
        <Plus size={26} strokeWidth={2.6} aria-hidden />
      </NavLink>
      <Tab {...tabs[2]} badge={needsMeCount} />
      <Tab {...tabs[3]} />
    </nav>
  )
}
