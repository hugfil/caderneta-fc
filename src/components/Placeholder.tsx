import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

/** Ecrã provisório da Fase 0: título + o que vai aparecer aqui. */
export function Placeholder({
  title,
  icon: Icon,
  phase,
  children,
}: {
  title: string
  icon: LucideIcon
  phase: string
  children: ReactNode
}) {
  return (
    <section>
      <h1 className="mb-4 font-d text-[32px] leading-none font-bold uppercase">{title}</h1>
      <div className="flex flex-col items-center gap-3 rounded-lg border border-line bg-s1 px-6 py-10 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-s2 text-tx2">
          <Icon size={26} />
        </span>
        <p className="max-w-xs text-tx2">{children}</p>
        <span className="rounded-full bg-s2 px-3 py-1 text-[11px] font-bold tracking-wider text-tx3 uppercase">
          {phase}
        </span>
      </div>
    </section>
  )
}
