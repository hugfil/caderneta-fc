import { Hourglass, X } from 'lucide-react'
import { dismissQuota, useAppStatus } from '../lib/status'

/**
 * O plano Spark dá 50 mil leituras e 20 mil escritas por dia; a quota volta à meia-noite
 * da Califórnia, ou seja, às 8h em Portugal (salvo nas semanas em que só um dos dois
 * mudou de hora).
 */
export const QUOTA_TEXT =
  'A app usa o plano grátis do Firebase e hoje já se gastou a quota diária. O que registares fica guardado neste aparelho e sincroniza quando a quota voltar, de manhã (por volta das 8h).'

/** Avisos globais no topo da app (por agora: quota diária do Spark esgotada). */
export function StatusBanner() {
  const { quota } = useAppStatus()
  if (!quota) return null
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 border-b border-amber/35 bg-amber/10 px-4 py-3 text-[13px] text-tx md:rounded-b-lg md:border-x"
    >
      <Hourglass size={16} className="mt-0.5 shrink-0 text-amber" aria-hidden />
      <p className="min-w-0 flex-1">
        <b>Limite diário atingido.</b> <span className="text-tx2">{QUOTA_TEXT}</span>
      </p>
      <button
        type="button"
        onClick={dismissQuota}
        aria-label="Fechar aviso"
        className="-m-2 grid size-10 shrink-0 place-items-center text-tx2"
      >
        <X size={18} />
      </button>
    </div>
  )
}
