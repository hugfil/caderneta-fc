import { WifiOff } from 'lucide-react'
import { useAuth } from '../auth/context'
import { Button } from '../components/Button'

export function ErroAcesso() {
  const { retry, signOut } = useAuth()
  return (
    <div className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 px-6">
      <span className="grid size-16 place-items-center rounded-full bg-red/15 text-red">
        <WifiOff size={30} />
      </span>
      <div>
        <h1 className="font-d text-[32px] leading-none font-bold uppercase">Sem ligação</h1>
        <p className="mt-3 text-tx2">
          Não foi possível confirmar o teu acesso. Verifica a rede e tenta outra vez.
        </p>
      </div>
      <div className="flex flex-col gap-3">
        <Button variant="pri" onClick={retry}>
          Tentar outra vez
        </Button>
        <Button variant="ghost" onClick={signOut}>
          Sair
        </Button>
      </div>
    </div>
  )
}
