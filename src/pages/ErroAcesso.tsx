import { Hourglass, WifiOff } from 'lucide-react'
import { useAuth } from '../auth/context'
import { Button } from '../components/Button'
import { QUOTA_TEXT } from '../components/StatusBanner'
import { useAppStatus } from '../lib/status'

export function ErroAcesso() {
  const { retry, signOut } = useAuth()
  const { quota } = useAppStatus()
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 px-6">
      <span className="grid size-16 place-items-center rounded-full bg-red/15 text-red">
        {quota ? <Hourglass size={30} /> : <WifiOff size={30} />}
      </span>
      <div>
        <h1 className="font-d text-[32px] leading-none font-bold uppercase">
          {quota ? 'Limite diário atingido' : 'Sem ligação'}
        </h1>
        <p className="mt-3 text-tx2">
          {quota
            ? QUOTA_TEXT
            : 'Não foi possível confirmar o teu acesso. Verifica a rede e tenta outra vez.'}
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
    </main>
  )
}
