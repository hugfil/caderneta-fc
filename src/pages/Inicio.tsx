import { House } from 'lucide-react'
import { useAuth } from '../auth/context'
import { Placeholder } from '../components/Placeholder'

export function Inicio() {
  const { user } = useAuth()
  const first = user?.displayName?.split(' ')[0]
  return (
    <Placeholder title={first ? `Olá, ${first}` : 'Início'} icon={House} phase="Fase 3">
      Aqui vais ver o progresso da caderneta ativa, o que falta, os repetidos e as últimas saquetas.
    </Placeholder>
  )
}
