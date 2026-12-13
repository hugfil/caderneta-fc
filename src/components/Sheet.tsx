import { X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/** Painel que sobe do fundo do ecrã (bottom sheet). Fecha com Esc ou a tocar fora. */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean
  onClose: () => void
  title?: ReactNode
  children: ReactNode
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-30 flex items-end justify-center" role="dialog" aria-modal>
      <button
        type="button"
        aria-label="Fechar"
        className="absolute inset-0 bg-[rgba(3,5,10,.6)]"
        onClick={onClose}
      />
      <div className="relative max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-t-xl border-t border-line bg-s2 px-4 pt-2 pb-[max(env(safe-area-inset-bottom),20px)]">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-s3" />
        {title && (
          <div className="mb-4 flex items-start gap-3">
            <h2 className="flex-1 font-d text-[22px] leading-tight font-bold uppercase">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="grid size-10 shrink-0 place-items-center rounded-full bg-s1 text-tx2"
            >
              <X size={20} />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>,
    document.body,
  )
}
