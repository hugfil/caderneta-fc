import { Check } from 'lucide-react'
import type { ReactNode } from 'react'

/**
 * Ilustração da página de entrada: um leque de três cromos com os estados da caderneta
 * (falta, tenho, repetido), desenhados com os mesmos tokens da grelha. Decorativa.
 */
export function LoginArt({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden className={`relative mx-auto h-[150px] w-[260px] ${className}`}>
      {/* Falta: tracejado, como na grelha. */}
      <Card className="top-4 left-3 -rotate-[11deg] border-[1.5px] border-dashed border-miss bg-bg/60">
        <span className="font-d text-[34px] leading-none font-bold text-tx3">7</span>
        <span className="mt-1 text-[12px] font-bold tracking-[.04em] text-tx3">AV</span>
      </Card>
      {/* Repetido: pastilha ciano com +1. */}
      <Card className="top-4 right-3 rotate-[11deg] border border-tx/12 bg-s2">
        <span className="absolute inset-x-3 top-0 h-[3px] rounded-b-[3px] bg-pri" />
        <span className="font-d text-[34px] leading-none font-bold">23</span>
        <span className="mt-1 text-[12px] font-bold tracking-[.04em] text-tx2">DC</span>
        <span className="absolute -top-2 -right-2 h-[22px] min-w-[28px] rounded-full bg-cyan px-1.5 text-center text-[13px] leading-[22px] font-bold text-on-cyan shadow-[0_0_0_2px_var(--color-bg)]">
          +1
        </span>
      </Card>
      {/* Tenho: risca verde e visto. */}
      <Card className="top-0 left-1/2 -translate-x-1/2 border border-tx/12 bg-s2 shadow-[0_18px_40px_-12px_var(--color-glow)]">
        <span className="absolute inset-x-3 top-0 h-[3px] rounded-b-[3px] bg-pri" />
        <span className="font-d text-[40px] leading-none font-bold">10</span>
        <span className="mt-1 text-[12px] font-bold tracking-[.04em] text-tx2">MC</span>
        <span className="absolute -bottom-2.5 left-1/2 grid size-7 -translate-x-1/2 place-items-center rounded-full bg-pri text-on-pri shadow-[0_0_0_3px_var(--color-bg)]">
          <Check size={16} strokeWidth={3} />
        </span>
      </Card>
    </div>
  )
}

function Card({ className, children }: { className: string; children: ReactNode }) {
  return (
    <div
      className={`absolute flex h-[126px] w-[100px] flex-col items-center justify-center rounded-[14px] ${className}`}
    >
      {children}
    </div>
  )
}
