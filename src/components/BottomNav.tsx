import { ArrowLeftRight, BookOpen, House, Plus, UserRound, type LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router'

const tabs: { to: string; label: string; icon: LucideIcon }[] = [
  { to: '/', label: 'Início', icon: House },
  { to: '/caderneta', label: 'Caderneta', icon: BookOpen },
  { to: '/trocas', label: 'Trocas', icon: ArrowLeftRight },
  { to: '/perfil', label: 'Perfil', icon: UserRound },
]

function Tab({ to, label, icon: Icon }: (typeof tabs)[number]) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        `flex h-[52px] flex-col items-center justify-center gap-1 text-[11px] font-semibold ${isActive ? 'text-pri' : 'text-tx3'}`
      }
    >
      {({ isActive }) => (
        <>
          <Icon size={22} strokeWidth={isActive ? 2.4 : 2} />
          {label}
        </>
      )}
    </NavLink>
  )
}

export function BottomNav() {
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 items-center border-t border-line bg-bg/95 px-2 pt-1.5 pb-[max(env(safe-area-inset-bottom),12px)]"
    >
      <Tab {...tabs[0]} />
      <Tab {...tabs[1]} />
      <NavLink
        to="/registo"
        aria-label="Registar saqueta"
        className="mx-auto -mt-6 grid size-14 place-items-center rounded-[18px] bg-pri text-on-pri shadow-[0_8px_24px_-6px_rgba(0,245,155,.55),0_0_0_4px_var(--color-bg)]"
      >
        <Plus size={26} strokeWidth={2.6} />
      </NavLink>
      <Tab {...tabs[2]} />
      <Tab {...tabs[3]} />
    </nav>
  )
}
