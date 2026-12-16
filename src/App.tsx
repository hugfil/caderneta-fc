import { lazy, Suspense, useEffect, type ComponentType } from 'react'
import { createBrowserRouter, Outlet, RouterProvider } from 'react-router'
import { useAuth } from './auth/context'
import { Layout } from './components/Layout'
import { Splash } from './components/Splash'
import { StatusBanner } from './components/StatusBanner'
import { TradesProvider } from './data/TradesProvider'
import { UserDataProvider } from './data/UserDataProvider'
import { AcessoReservado } from './pages/AcessoReservado'
import { Caderneta } from './pages/Caderneta'
import { ConfirmarEmail } from './pages/ConfirmarEmail'
import { ErroAcesso } from './pages/ErroAcesso'
import { ErroApp } from './pages/ErroApp'
import { Inicio } from './pages/Inicio'
import { Login } from './pages/Login'
import { NaoEncontrado } from './pages/NaoEncontrado'
import { Perfil } from './pages/Perfil'

/** Ecrãs de administração: só para admins (as regras do Firestore também o garantem). */
function AdminOnly() {
  const { isAdmin } = useAuth()
  return isAdmin ? (
    <Outlet />
  ) : (
    <div className="mx-auto max-w-xl px-4">
      <NaoEncontrado />
    </div>
  )
}

/** Raiz de todos os ecrãs: avisos globais (quota do Spark) por cima de tudo. */
function Root() {
  return (
    <>
      <div className="mx-auto max-w-xl md:max-w-5xl">
        <StatusBanner />
      </div>
      <Outlet />
    </>
  )
}

// Ecrãs menos usados em ficheiros à parte: a app abre mais depressa (a PWA guarda-os todos
// em cache na mesma, por isso continuam a funcionar offline).
const page =
  <K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) =>
  async () => ({ Component: (await load())[name] })

// Links dos emails do Firebase Auth (palavra-passe nova, confirmar email): abrem com ou sem sessão.
const AcaoEmail = lazy(() => import('./pages/AcaoEmail').then((m) => ({ default: m.AcaoEmail })))
const isAction = () => window.location.pathname === '/acao'

// Router de dados (createBrowserRouter): necessário para avisar antes de sair do editor sem gravar.
const router = createBrowserRouter([
  {
    element: <Root />,
    errorElement: <ErroApp />,
    HydrateFallback: Splash,
    children: [
      { path: '/registo', lazy: page(() => import('./pages/Registo'), 'Registo') },
      {
        path: '/cadernetas',
        lazy: page(() => import('./pages/EscolherCaderneta'), 'EscolherCaderneta'),
      },
      { path: '/conquistas', lazy: page(() => import('./pages/Conquistas'), 'Conquistas') },
      { path: '/privacidade', lazy: page(() => import('./pages/Privacidade'), 'Privacidade') },
      {
        path: '/admin',
        element: <AdminOnly />,
        children: [
          {
            path: 'cadernetas',
            lazy: page(() => import('./pages/admin/AdminCadernetas'), 'AdminCadernetas'),
          },
          {
            path: 'cadernetas/:id',
            lazy: page(() => import('./pages/admin/EditorCaderneta'), 'EditorCaderneta'),
          },
          {
            path: 'convidados',
            lazy: page(() => import('./pages/admin/Convidados'), 'Convidados'),
          },
          { path: '*', element: <NaoEncontrado /> },
        ],
      },
      {
        element: <Layout />,
        children: [
          { index: true, element: <Inicio /> },
          { path: 'caderneta', element: <Caderneta /> },
          { path: 'trocas', lazy: page(() => import('./pages/Trocas'), 'Trocas') },
          { path: 'perfil', element: <Perfil /> },
          { path: '*', element: <NaoEncontrado /> },
        ],
      },
    ],
  },
])

export default function App() {
  const { status } = useAuth()

  // Sem sessão, o endereço volta a "/": ao sair da conta não fica /perfil no ecrã de entrada,
  // e ao entrar abre sempre o Início.
  useEffect(() => {
    if (status === 'signedOut' && !isAction() && router.state.location.pathname !== '/')
      void router.navigate('/', { replace: true })
  }, [status])

  if (isAction())
    return (
      <Suspense fallback={<Splash />}>
        <AcaoEmail />
      </Suspense>
    )

  switch (status) {
    case 'loading':
      return <Splash />
    case 'checking':
      return <Splash label="A confirmar o acesso…" />
    case 'signedOut':
      return <Login />
    case 'unverified':
      return <ConfirmarEmail />
    case 'denied':
      return <AcessoReservado />
    case 'error':
      return <ErroAcesso />
  }

  return (
    <UserDataProvider>
      <TradesProvider>
        <RouterProvider router={router} />
      </TradesProvider>
    </UserDataProvider>
  )
}
