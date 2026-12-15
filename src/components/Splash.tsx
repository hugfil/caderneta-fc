import { useEffect, useLayoutEffect, useState } from 'react'
import { bootEl, bootLabel, holdBoot, introPlayed } from '../lib/boot'
import { Logo } from './Logo'

/**
 * Ecrã de arranque: o ícone da app animado (public/splash-*.svg e as classes splash-* do index.html: o
 * cromo entra a rodar, a bola cai do cimo do ecrã, salta e fica a girar), o nome e o estado. Enquanto o ecrã do index.html (#boot) estiver à vista,
 * usa-o e só lhe muda o texto, para a animação não recomeçar. Ao abrir a app, a entrada
 * (cerca de 3,3 s) chega sempre ao fim e fica um instante antes de o ecrã sair. Depois (ex.: a
 * confirmar o acesso a seguir ao login) o ícone aparece já no lugar, sem repetir a entrada.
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
        {/* Classes do index.html (as mesmas do ecrã de arranque). */}
        <div className={`splash-art ${introPlayed ? 'splash-still' : ''}`}>
          <img className="splash-card" src="/splash-card.svg" alt="" />
          <img className="splash-ball" src="/splash-ball.svg" alt="" />
        </div>
        <Logo className="text-[36px]!" />
        <span className="text-[13px] text-tx3">{label}</span>
      </div>
    </div>
  )
}
