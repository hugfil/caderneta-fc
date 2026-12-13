import { RotateCw, TriangleAlert } from 'lucide-react'
import { isRouteErrorResponse, useRouteError } from 'react-router'
import { Button } from '../components/Button'
import { NaoEncontrado } from './NaoEncontrado'

/** Erro inesperado num ecrã. Depois de uma atualização, pode faltar um ficheiro antigo: recarregar resolve. */
export function ErroApp() {
  const error = useRouteError()
  if (isRouteErrorResponse(error) && error.status === 404)
    return (
      <div className="mx-auto max-w-xl px-4">
        <NaoEncontrado />
      </div>
    )
  console.error('Erro no ecrã', error)
  return <ErroAppView />
}

export function ErroAppView() {
  return (
    <div
      role="alert"
      className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 px-6"
    >
      <span className="grid size-16 place-items-center rounded-full bg-red/15 text-red">
        <TriangleAlert size={30} aria-hidden />
      </span>
      <div>
        <h1 className="font-d text-[32px] leading-none font-bold uppercase">Algo correu mal</h1>
        <p className="mt-3 text-tx2">
          Este ecrã teve um erro inesperado. Os teus cromos estão a salvo: recarrega a app para
          continuar. Se acabou de sair uma versão nova, recarregar também a vai buscar.
        </p>
      </div>
      <div className="flex flex-col gap-3">
        <Button variant="pri" onClick={() => window.location.reload()}>
          <RotateCw size={18} aria-hidden /> Recarregar
        </Button>
        <Button variant="ghost" onClick={() => window.location.assign('/')}>
          Ir para o início
        </Button>
      </div>
    </div>
  )
}
