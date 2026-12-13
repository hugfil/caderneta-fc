import { Outlet } from 'react-router'
import { BottomNav } from './BottomNav'
import { Celebracao } from './Celebracao'
import { Header } from './Header'

/**
 * Ecrãs principais. Telemóvel: uma coluna com a barra de navegação em baixo.
 * Tablet e computador (≥ 768 px): navegação numa coluna à esquerda e conteúdo mais largo.
 */
export function Layout() {
  return (
    <div className="min-h-dvh bg-[radial-gradient(120%_40%_at_50%_0%,rgba(0,245,155,.08),transparent)] md:pl-24">
      <a
        href="#conteudo"
        className="sr-only z-50 rounded bg-pri px-4 py-3 font-bold text-on-pri focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Saltar para o conteúdo
      </a>
      <div className="mx-auto max-w-xl md:max-w-5xl">
        <Header />
        <main id="conteudo" tabIndex={-1} className="px-4 pt-2 pb-32 outline-none md:px-6 md:pb-12">
          <Outlet />
        </main>
      </div>
      <BottomNav />
      <Celebracao />
    </div>
  )
}
