import { X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

// Painéis abertos, do mais antigo ao mais recente: só o de cima responde ao Esc e ao Tab
// (ex.: o seletor de cor aberto por cima do painel da secção).
const stack: symbol[] = []

/**
 * Painel que sobe do fundo do ecrã (bottom sheet); em tablet e computador abre ao centro.
 * Fecha com o X, a arrastar para baixo, com Esc ou a tocar fora. O foco do teclado entra no
 * painel ao abrir, fica preso lá dentro (Tab) e volta ao botão de origem ao fechar.
 */
export function Sheet({
  open,
  onClose,
  title,
  label,
  footer,
  children,
}: {
  open: boolean
  onClose: () => void
  title?: ReactNode
  /** Nome para leitores de ecrã quando não há título visível. */
  label?: string
  /** Botões de ação, fixos no fundo do painel (o conteúdo faz scroll por cima deles). */
  footer?: ReactNode
  children: ReactNode
}) {
  const [drag, setDrag] = useState(0)
  const startY = useRef<number | null>(null)
  const panel = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return
    const me = Symbol()
    stack.push(me)
    const opener = document.activeElement as HTMLElement | null
    // Foca o painel (não o primeiro campo: no telemóvel isso abriria o teclado sem querer).
    panel.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (stack.at(-1) !== me) return
      if (e.key === 'Escape') return closeRef.current()
      if (e.key !== 'Tab' || !panel.current) return
      const items = panel.current.querySelectorAll<HTMLElement>(
        'button:not(:disabled), a[href], input:not(:disabled), select, textarea, [tabindex]:not([tabindex="-1"])',
      )
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      if (e.shiftKey && (active === first || active === panel.current)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && active === last) {
        e.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      stack.splice(stack.indexOf(me), 1)
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
      opener?.focus?.({ preventScroll: true })
    }
  }, [open])

  if (!open) return null

  // Arrastar para baixo pela pega (ou pelo título) fecha a partir de 80 px.
  const dragHandlers = {
    onPointerDown: (e: PointerEvent) => {
      startY.current = e.clientY
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    onPointerMove: (e: PointerEvent) => {
      if (startY.current !== null) setDrag(Math.max(0, e.clientY - startY.current))
    },
    onPointerUp: () => {
      if (drag > 80) onClose()
      startY.current = null
      setDrag(0)
    },
    onPointerCancel: () => {
      startY.current = null
      setDrag(0)
    },
  }

  return createPortal(
    <div className="fixed inset-0 z-30 flex items-end justify-center sm:items-center sm:p-6">
      <button
        type="button"
        aria-label="Fechar"
        tabIndex={-1}
        className="absolute inset-0 animate-[fade_.2s_ease-out] bg-scrim"
        onClick={onClose}
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-label={title ? undefined : label}
        tabIndex={-1}
        style={drag ? { transform: `translateY(${drag}px)` } : undefined}
        className="sheet-max relative flex w-full max-w-xl animate-[sheet-up_.22s_cubic-bezier(.2,.8,.2,1)] flex-col rounded-t-xl border-t border-line bg-s2 outline-none sm:rounded-xl sm:border"
      >
        {/* Pega e título ficam fixos; só o conteúdo faz scroll (painéis mais altos que o ecrã). */}
        <div className="shrink-0 px-4">
          <div {...dragHandlers} className="-mx-4 flex touch-none justify-center pt-2 pb-3 sm:pb-1">
            <div className="h-1 w-10 rounded-full bg-s3 sm:invisible" />
          </div>
          {title && (
            <div className="mb-4 flex items-start gap-3">
              <h2
                id={titleId}
                className="flex-1 font-d text-[22px] leading-tight font-bold uppercase"
              >
                {title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar"
                className="grid size-10 shrink-0 place-items-center rounded-full bg-s1 text-tx2"
              >
                <X size={20} aria-hidden />
              </button>
            </div>
          )}
        </div>
        <div
          className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 ${footer ? 'pb-3' : 'pb-[max(env(safe-area-inset-bottom),20px)] sm:pb-5'}`}
        >
          {children}
        </div>
        {footer && (
          <div className="shrink-0 border-t border-line px-4 pt-3 pb-[max(env(safe-area-inset-bottom),16px)] sm:pb-5">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
