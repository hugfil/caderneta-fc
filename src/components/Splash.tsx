import { useEffect, useLayoutEffect, useState } from 'react'
import { bootEl, bootLabel, holdBoot } from '../lib/boot'
import { Logo } from './Logo'

/**
 * Ecrã de arranque: o ícone da app animado (public/splash.svg: o cromo entra a rodar, a bola cai,
 * salta e fica a girar), o nome e o estado. Enquanto o ecrã do index.html (#boot) estiver à vista,
 * usa-o e só lhe muda o texto, para a animação não recomeçar. Ao abrir a app, a entrada
 * (cerca de 1,5 s) chega sempre ao fim antes de o ecrã sair.
 */
export function Splash({ label = 'A carregar…' }: { label?: string }) {
  const [boot] = useState(() => bootEl() !== null)
  useEffect(() => (boot ? holdBoot() : undefined), [boot])
  useLayoutEffect(() => {
    if (boot) bootLabel(label)
  }, [boot, label])

  if (boot) return <div className="min-h-dvh" />
  return (
    <div className="grid min-h-dvh place-items-center" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-2">
        <img src="/splash.svg" alt="" width={136} height={136} />
        <Logo />
        <span className="text-[12px] text-tx3">{label}</span>
      </div>
    </div>
  )
}
