import { createBrowserRouter, Outlet, RouterProvider } from 'react-router'
import { useAuth } from './auth/context'
import { Layout } from './components/Layout'
import { Splash } from './components/Splash'
import { TradesProvider } from './data/TradesProvider'
import { UserDataProvider } from './data/UserDataProvider'
import { AcessoReservado } from './pages/AcessoReservado'
import { AdminCadernetas } from './pages/admin/AdminCadernetas'
import { Convidados } from './pages/admin/Convidados'
import { EditorCaderneta } from './pages/admin/EditorCaderneta'
import { Caderneta } from './pages/Caderneta'
import { Conquistas } from './pages/Conquistas'
import { ConfirmarEmail } from './pages/ConfirmarEmail'
import { ErroAcesso } from './pages/ErroAcesso'
import { EscolherCaderneta } from './pages/EscolherCaderneta'
import { Inicio } from './pages/Inicio'
import { Login } from './pages/Login'
import { NaoEncontrado } from './pages/NaoEncontrado'
import { Perfil } from './pages/Perfil'
import { Registo } from './pages/Registo'
import { Trocas } from './pages/Trocas'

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

// Router de dados (createBrowserRouter): necessário para avisar antes de sair do editor sem gravar.
const router = createBrowserRouter([
  { path: '/registo', element: <Registo /> },
  { path: '/cadernetas', element: <EscolherCaderneta /> },
  { path: '/conquistas', element: <Conquistas /> },
  {
    path: '/admin',
    element: <AdminOnly />,
    children: [
      { path: 'cadernetas', element: <AdminCadernetas /> },
      { path: 'cadernetas/:id', element: <EditorCaderneta /> },
      { path: 'convidados', element: <Convidados /> },
      { path: '*', element: <NaoEncontrado /> },
    ],
  },
  {
    element: <Layout />,
    children: [
      { index: true, element: <Inicio /> },
      { path: 'caderneta', element: <Caderneta /> },
      { path: 'trocas', element: <Trocas /> },
      { path: 'perfil', element: <Perfil /> },
      { path: '*', element: <NaoEncontrado /> },
    ],
  },
])

export default function App() {
  const { status } = useAuth()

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
