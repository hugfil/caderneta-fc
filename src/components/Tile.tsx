import { useEffect, useRef, useState } from 'react'
import type { Sticker } from '../lib/album'

/** Letra do nome no cromo: o nome vai inteiro, em até duas linhas, e encolhe se for comprido. */
function nameSize(name: string) {
  const longest = Math.max(...name.split(/\s+/).map((w) => w.length))
  if (name.length > 18 || longest > 10) return 'text-[9px]'
  return 'text-[10px]'
}

/**
 * Cromo na grelha. O estado vê-se pela forma, não só pela cor (DESIGN_REFINADO.md):
 * tracejado = falta, gradiente = tenho (verde; dourado nos especiais), pastilha ciano =
 * repetidos. Ao passar de "falta" a "tenho", enche-se na diagonal, no sentido do gradiente.
 */
export function Tile({
  sticker,
  count,
  onClick,
  size = 'md',
}: {
  sticker: Sticker
  count: number
  onClick?: () => void
  size?: 'md' | 'lg'
}) {
  const have = count > 0
  const special = sticker.type !== ''
  // Enche-se só quando passa de 0 para 1 com o cromo à vista (não ao abrir a página).
  const prev = useRef(count)
  const [filling, setFilling] = useState(false)
  useEffect(() => {
    if (prev.current === 0 && count > 0) {
      setFilling(true)
      const t = setTimeout(() => setFilling(false), 750)
      prev.current = count
      return () => clearTimeout(t)
    }
    prev.current = count
  }, [count])

  let box: string
  if (special && have) box = 'cfc-have cfc-have-gold text-tx'
  else if (special) box = 'border-[1.5px] border-dashed border-gold/45 bg-transparent text-gold'
  else if (have) box = 'cfc-have text-tx'
  else box = 'border-[1.5px] border-dashed border-miss bg-transparent text-tx3'

  const name = sticker.name.trim()
  const showName = name !== '' && size === 'md'
  // O nome acessível começa pelo texto visível (número, posição e nome) e acrescenta o resto.
  const details = `: ${
    have ? (count > 1 ? `tens ${count}, ${count - 1} repetidos` : 'tens') : 'em falta'
  }${special ? ', especial' : ''}`

  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex aspect-[5/6] flex-col items-center justify-center rounded-[10px] px-1 transition-transform active:scale-95 ${box} ${filling ? 'cfc-fill' : ''} ${size === 'lg' ? 'w-16 shrink-0' : 'w-full'}`}
    >
      <span
        className={`font-d leading-none font-bold ${have ? (special ? 'text-gold' : 'text-pri') : ''} ${size === 'lg' ? 'text-[26px]' : sticker.n.length > 3 ? 'text-[17px]' : showName ? 'text-[20px]' : 'text-[22px]'}`}
      >
        {sticker.n}
      </span>{' '}
      {showName && (
        <span
          className={`mt-[3px] line-clamp-2 w-full text-center leading-[1.15] font-semibold [overflow-wrap:anywhere] hyphens-auto ${nameSize(name)}`}
        >
          {name}
        </span>
      )}{' '}
      {sticker.pos && (
        <span
          className={`leading-none font-bold tracking-[.04em] ${showName ? 'mt-[2px] text-[9px]' : 'mt-[3px] text-[11px]'}`}
        >
          {sticker.pos}
        </span>
      )}
      <span className="sr-only">{details}</span>
      {count > 1 && (
        <span
          aria-hidden
          className="absolute -top-1.5 -right-1.5 h-[18px] min-w-[22px] rounded-full bg-cyan px-[5px] text-center text-[11px] leading-[18px] font-bold text-on-cyan shadow-[0_0_0_2px_var(--color-bg)]"
        >
          +{count - 1}
        </span>
      )}
    </button>
  )
}
