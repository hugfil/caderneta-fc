import type { Sticker } from '../lib/album'

/**
 * Cromo na grelha. O estado vê-se pela forma, não só pela cor (DESIGN_REFINADO.md):
 * tracejado = falta, risca = tenho, pastilha ciano = repetidos, moldura dourada = especial.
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
  let box: string
  if (special && have)
    box =
      'border-[1.5px] border-gold bg-[linear-gradient(160deg,color-mix(in_srgb,var(--color-gold)_20%,transparent),var(--color-s2)_65%)]'
  else if (special) box = 'border-[1.5px] border-dashed border-gold/45 bg-transparent'
  else if (have) box = 'border border-tx/12 bg-s2'
  else box = 'border-[1.5px] border-dashed border-miss bg-transparent'

  const numColor = special ? 'text-gold' : have ? 'text-tx' : 'text-tx3'
  // O nome acessível começa pelo texto visível (número e posição) e acrescenta o resto.
  const details = `${sticker.name ? `, ${sticker.name}` : ''}: ${
    have ? (count > 1 ? `tens ${count}, ${count - 1} repetidos` : 'tens') : 'em falta'
  }${special ? ', especial' : ''}`

  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex aspect-[5/6] flex-col items-center justify-center rounded-[10px] transition-transform active:scale-95 ${box} ${size === 'lg' ? 'w-16 shrink-0' : 'w-full'}`}
    >
      {have && (
        <span
          className={`absolute inset-x-2 top-0 h-[3px] rounded-b-[3px] ${special ? 'bg-gold' : 'bg-pri'}`}
        />
      )}
      <span
        className={`font-d leading-none font-bold ${numColor} ${size === 'lg' ? 'text-[26px]' : sticker.n.length > 3 ? 'text-[17px]' : 'text-[22px]'}`}
      >
        {sticker.n}
      </span>{' '}
      {sticker.pos && (
        <span
          className={`mt-[3px] text-[11px] leading-none font-bold tracking-[.04em] ${have ? 'text-tx2' : 'text-tx3'}`}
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
