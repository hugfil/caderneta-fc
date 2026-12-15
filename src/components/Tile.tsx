import { useEffect, useRef, useState } from 'react'
import type { Section, Sticker, StickerType, TypeIconName } from '../lib/album'
import { TypeIcon } from './TypeIcon'
import { typeMarked, typeStyle } from '../lib/typeStyle'
import { SectionDot } from './ui'

/** Letra do nome no cromo: o nome vai inteiro, em até duas linhas, e encolhe se for comprido. */
function nameSize(name: string, lg: boolean) {
  const longest = Math.max(...name.split(/\s+/).map((w) => w.length))
  if (name.length > 18 || longest > 10) return lg ? 'text-[10px]' : 'text-[9px]'
  return lg ? 'text-[11.5px]' : 'text-[10px]'
}

/**
 * Cromo na grelha. Número no topo, nome ao meio e posição em baixo, mais pequena e suave.
 * O estado vê-se pela forma, não só pela cor (DESIGN_REFINADO.md):
 * tracejado = falta, gradiente = tenho (verde; na cor do tipo quando o tipo se destaca, ex.:
 * dourado nos especiais), pastilha ciano = repetidos. Ao passar de "falta" a "tenho", enche-se na
 * diagonal, no sentido do gradiente. Nos tipos que ficam no clube, o ícone do tipo vai no canto;
 * nas secções próprias, uma risca em baixo mostra a cor do clube do jogador.
 */
export function Tile({
  sticker,
  count,
  onClick,
  size = 'md',
  type,
  club,
  tall = false,
  logo,
  icon,
}: {
  sticker: Sticker
  count: number
  onClick?: () => void
  size?: 'md' | 'lg'
  type?: StickerType
  /** Clube do jogador, para a risca de cor (só nas secções próprias). */
  club?: Section
  /** Proporção de um cromo real (5:7), mais alto que o da grelha. */
  tall?: boolean
  /** Imagem (ex.: emblema do clube) no lugar do nome. */
  logo?: string
  /** Ícone no canto mesmo sem destaque do tipo (ex.: a coroa num Megacraques em falta). */
  icon?: TypeIconName
}) {
  const have = count > 0
  const marked = typeMarked(type)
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
  if (marked && have) box = 'cfc-have cfc-have-type text-tx'
  else if (marked)
    box =
      'border-[1.5px] border-dashed border-[color-mix(in_srgb,var(--type-ink)_50%,transparent)] bg-transparent text-[var(--type-ink)]'
  else if (have) box = 'cfc-have text-tx'
  else box = 'border-[1.5px] border-dashed border-miss bg-transparent text-tx3'

  const name = sticker.name.trim()
  const lg = size === 'lg'
  // O grande (ficha do cromo) tem sempre a proporção de um cromo real.
  const real = tall || lg
  const showName = name !== ''
  // O nome acessível começa pelo texto visível (número, posição e nome) e acrescenta o resto.
  const details = `: ${
    have ? (count > 1 ? `tens ${count}, ${count - 1} repetidos` : 'tens') : 'em falta'
  }${marked && type ? `, ${type.name}` : ''}${club ? `, ${club.name}` : ''}`

  // Com nome, o cromo tem três zonas fixas: número no topo, nome ao meio e posição em baixo,
  // para que todos fiquem alinhados na grelha, seja qual for o tamanho do nome.
  const stacked = showName || !!logo
  const numSize = lg
    ? stacked
      ? 'text-[24px]'
      : 'text-[28px]'
    : sticker.n.length > 3
      ? 'text-[17px]'
      : stacked
        ? 'text-[19px]'
        : 'text-[22px]'

  return (
    <button
      type="button"
      onClick={onClick}
      style={marked ? typeStyle(type) : undefined}
      className={`relative flex ${real ? 'aspect-[5/7]' : 'aspect-[5/6]'} flex-col items-center rounded-[10px] px-1 transition-transform active:scale-95 ${stacked ? `justify-between pt-[5px] ${club ? 'pb-[9px]' : 'pb-[5px]'}` : 'justify-center'} ${marked ? 'cfc-type' : ''} ${box} ${filling ? 'cfc-fill' : ''} ${lg ? 'w-[76px] shrink-0' : 'w-full'}`}
    >
      <span
        className={`font-d leading-none font-bold ${have ? (marked ? 'text-[var(--type-ink)]' : 'text-pri') : ''} ${numSize}`}
      >
        {sticker.n}
      </span>{' '}
      {stacked && (
        <span className="flex min-h-0 w-full flex-1 items-center justify-center">
          {logo ? (
            <img
              src={logo}
              alt=""
              className={`max-h-full w-full scale-110 object-contain ${have ? '' : 'opacity-40 grayscale'}`}
            />
          ) : (
            <span
              className={`line-clamp-2 w-full text-center leading-[1.15] font-semibold [overflow-wrap:anywhere] hyphens-auto ${nameSize(name, lg)}`}
            >
              {name}
            </span>
          )}
        </span>
      )}{' '}
      {sticker.pos ? (
        <span
          className={`leading-none tracking-[.06em] ${stacked ? `${lg ? 'text-[9.5px]' : 'text-[8px]'} font-semibold ${have ? 'text-tx2' : ''}` : 'mt-[3px] text-[11px] font-bold'}`}
        >
          {sticker.pos}
        </span>
      ) : (
        stacked && <span aria-hidden className="h-[8px]" />
      )}
      <span className="sr-only">{details}</span>
      {((marked && type?.place === 'club') || icon) && (
        <TypeIcon
          icon={icon ?? type?.icon}
          size={size === 'lg' ? 14 : 11}
          strokeWidth={2.4}
          className={`absolute top-1 left-1 ${marked ? 'text-[var(--type-ink)]' : ''}`}
        />
      )}
      {club && (
        <SectionDot
          color={club.color}
          color2={club.color2}
          pattern={club.pattern}
          className="absolute bottom-1 left-1/2 h-[3px] w-1/2 -translate-x-1/2 rounded-full"
        />
      )}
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
