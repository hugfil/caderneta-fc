import { Logo } from './Logo'

export function Splash({ label = 'A carregar…' }: { label?: string }) {
  return (
    <div className="grid min-h-dvh place-items-center" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-3">
        <Logo />
        <span className="text-[12px] text-tx3">{label}</span>
      </div>
    </div>
  )
}
