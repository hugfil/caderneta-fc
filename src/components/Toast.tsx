import { Check } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/** Aviso curto no fundo do ecrã, com ação opcional (ex.: Desfazer). Fecha sozinho. */
export function Toast({
  title,
  detail,
  action,
  onAction,
  onClose,
  duration = 8000,
  position = 'bottom-24',
}: {
  title: ReactNode
  detail?: ReactNode
  action?: string
  onAction?: () => void
  onClose: () => void
  duration?: number
  /** Posição (classe Tailwind), para não tapar a barra inferior nem o teclado do registo. */
  position?: string
}) {
  // O temporizador não recomeça quando o ecrã volta a desenhar (ex.: a cada tecla).
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  }, [onClose])
  useEffect(() => {
    const t = setTimeout(() => close.current(), duration)
    return () => clearTimeout(t)
  }, [duration])

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-x-0 z-40 mx-auto w-[calc(100%-24px)] max-w-[552px] ${position}`}
    >
      <div className="flex items-center gap-2.5 rounded-[14px] bg-[#e2e8f0] px-3.5 py-3 font-semibold text-bg shadow-[0_12px_30px_-8px_rgba(0,0,0,.6)]">
        <Check size={20} className="shrink-0 text-[#047857]" />
        <div className="min-w-0 flex-1">
          {title}
          {detail && <div className="text-[12px] font-normal text-[#334155]">{detail}</div>}
        </div>
        {action && (
          <button
            type="button"
            onClick={() => {
              onAction?.()
              onClose()
            }}
            className="-my-2 -mr-1 h-11 shrink-0 rounded px-2 font-bold text-[#047857]"
          >
            {action}
          </button>
        )}
      </div>
    </div>,
    document.body,
  )
}
