import { Check, CircleAlert, Info, Undo2, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

export type ToastTone = 'ok' | 'info' | 'err'

const TONE: Record<ToastTone, { icon: LucideIcon; ink: string; bg: string; bar: string }> = {
  ok: { icon: Check, ink: 'text-pri', bg: 'bg-pri/15', bar: 'bg-pri' },
  info: { icon: Info, ink: 'text-cyan', bg: 'bg-cyan/15', bar: 'bg-cyan' },
  err: { icon: CircleAlert, ink: 'text-red', bg: 'bg-red/15', bar: 'bg-red' },
}

/**
 * Aviso curto (cartão), com ação opcional (ex.: Desfazer). Usa as superfícies do tema: escuro no
 * tema escuro e branco no claro. Fecha sozinho (a barra em baixo mostra o tempo que falta), a
 * arrastar para o lado ou para baixo; o tempo para enquanto o dedo está em cima.
 */
export function Toast({
  title,
  detail,
  action,
  onAction,
  onClose,
  tone = 'ok',
  duration = 8000,
  position = 'bottom-24',
}: {
  title: ReactNode
  detail?: ReactNode
  action?: string
  onAction?: () => void
  onClose: () => void
  tone?: ToastTone
  duration?: number
  /** Posição (classe Tailwind), para não tapar a barra inferior nem o teclado do registo. */
  position?: string
}) {
  // O temporizador não recomeça quando o ecrã volta a desenhar (ex.: a cada tecla).
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  }, [onClose])

  const [held, setHeld] = useState(false)
  const left = useRef(duration)
  useEffect(() => {
    if (held) return
    const start = Date.now()
    const t = setTimeout(() => close.current(), left.current)
    return () => {
      clearTimeout(t)
      left.current = Math.max(0, left.current - (Date.now() - start))
    }
  }, [held])

  // Arrastar para o lado ou para baixo fecha a partir de 70 px.
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null)
  const from = useRef<{ x: number; y: number } | null>(null)
  const handlers = {
    onPointerDown: (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest('button')) return
      from.current = { x: e.clientX, y: e.clientY }
      e.currentTarget.setPointerCapture(e.pointerId)
      setHeld(true)
    },
    onPointerMove: (e: PointerEvent) => {
      if (!from.current) return
      const x = e.clientX - from.current.x
      const y = Math.max(0, e.clientY - from.current.y)
      setDrag(Math.abs(x) > y ? { x, y: 0 } : { x: 0, y })
    },
    onPointerUp: () => {
      const d = drag
      from.current = null
      setDrag(null)
      setHeld(false)
      if (d && (Math.abs(d.x) > 70 || d.y > 70)) close.current()
    },
    onPointerCancel: () => {
      from.current = null
      setDrag(null)
      setHeld(false)
    },
  }

  const t = TONE[tone]
  const Icon = t.icon
  const away = drag ? Math.max(Math.abs(drag.x), drag.y) : 0

  return createPortal(
    <div
      role={tone === 'err' ? 'alert' : 'status'}
      aria-live={tone === 'err' ? 'assertive' : 'polite'}
      className={`fixed inset-x-0 z-40 mx-auto w-[calc(100%-24px)] max-w-[552px] ${position}`}
    >
      <div
        {...handlers}
        style={
          drag
            ? {
                transform: `translate(${drag.x}px, ${drag.y}px)`,
                opacity: Math.max(0.3, 1 - away / 160),
              }
            : undefined
        }
        className="relative flex touch-none items-center gap-3 overflow-hidden rounded-lg border border-toast-line bg-toast py-3 pr-3 pl-3 text-on-toast shadow-[0_16px_36px_-10px_var(--color-toast-shadow)] motion-safe:animate-[toast-in_.32s_cubic-bezier(.2,1.3,.4,1)]"
      >
        <span className={`grid size-9 shrink-0 place-items-center rounded-full ${t.bg}`}>
          <Icon size={19} strokeWidth={2.5} className={t.ink} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="font-bold">{title}</div>
          {detail && <div className="text-[12px] text-toast2">{detail}</div>}
        </div>
        {action && (
          <button
            type="button"
            onClick={() => {
              onAction?.()
              onClose()
            }}
            className={`flex h-10 shrink-0 items-center gap-1.5 rounded border-[1.5px] border-current px-3 text-[13px] font-bold ${t.ink}`}
          >
            {action === 'Desfazer' && <Undo2 size={15} strokeWidth={2.5} aria-hidden />}
            {action}
          </button>
        )}
        {/* Tempo que falta para fechar (para enquanto o dedo está em cima). */}
        <span
          aria-hidden
          className={`absolute bottom-0 left-0 h-[3px] w-full origin-left opacity-80 ${t.bar}`}
          style={{
            animation: `toast-time ${duration}ms linear forwards`,
            animationPlayState: held ? 'paused' : 'running',
          }}
        />
      </div>
    </div>,
    document.body,
  )
}
