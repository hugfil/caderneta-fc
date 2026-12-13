import { Outlet } from 'react-router'
import { BottomNav } from './BottomNav'
import { Celebracao } from './Celebracao'
import { Header } from './Header'

export function Layout() {
  return (
    <div className="mx-auto min-h-dvh max-w-xl bg-[radial-gradient(120%_40%_at_50%_0%,rgba(0,245,155,.08),transparent)]">
      <Header />
      <main className="px-4 pt-2 pb-32">
        <Outlet />
      </main>
      <BottomNav />
      <Celebracao />
    </div>
  )
}
