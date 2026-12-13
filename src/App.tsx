import { BrowserRouter, Route, Routes } from 'react-router'
import { useAuth } from './auth/context'
import { Layout } from './components/Layout'
import { Splash } from './components/Splash'
import { AcessoReservado } from './pages/AcessoReservado'
import { Caderneta } from './pages/Caderneta'
import { ErroAcesso } from './pages/ErroAcesso'
import { Inicio } from './pages/Inicio'
import { Login } from './pages/Login'
import { NaoEncontrado } from './pages/NaoEncontrado'
import { Perfil } from './pages/Perfil'
import { Registo } from './pages/Registo'
import { Trocas } from './pages/Trocas'

export default function App() {
  const { status } = useAuth()

  switch (status) {
    case 'loading':
      return <Splash />
    case 'checking':
      return <Splash label="A confirmar o acesso…" />
    case 'signedOut':
      return <Login />
    case 'denied':
      return <AcessoReservado />
    case 'error':
      return <ErroAcesso />
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/registo" element={<Registo />} />
        <Route element={<Layout />}>
          <Route index element={<Inicio />} />
          <Route path="caderneta" element={<Caderneta />} />
          <Route path="trocas" element={<Trocas />} />
          <Route path="perfil" element={<Perfil />} />
          <Route path="*" element={<NaoEncontrado />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
