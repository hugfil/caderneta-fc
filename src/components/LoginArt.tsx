import type { CSSProperties, ReactNode } from 'react'
import { DEFAULT_TYPE, defaultTypes, type Section, type Sticker } from '../lib/album'
import { Tile } from './Tile'

const TYPES = defaultTypes()
const type = (id: string) => TYPES.find((t) => t.id === id)

/** Clube fictício, só para a risca de cor do cromo da série especial. */
const CLUB: Section = {
  id: 'FC',
  name: 'Clube',
  color: '#e11d48',
  color2: '#ffffff',
  pattern: 'v',
  range: null,
}

const sticker = (n: string, name: string, pos: string, t: string, section = 'FC'): Sticker => ({
  n,
  name,
  pos,
  section,
  type: t,
  rarity: 0,
})

/**
 * Ilustração da página de entrada: um leque de três cromos desenhados com o próprio cromo da
 * grelha (components/Tile.tsx), para ficar sempre igual ao da caderneta. Mostra os estados
 * (falta, tenho, repetido) e uma série especial com a cor e o ícone do tipo. Decorativa: fica
 * fora da árvore de acessibilidade e do foco.
 */
export function LoginArt({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden
      inert
      className={`relative mx-auto h-[150px] w-full max-w-[310px] ${className}`}
    >
      {/* Falta: tracejado. */}
      <Card style={{ top: 22, left: 4, rotate: '-10deg' }}>
        <Tile sticker={sticker('7', 'Rui Costa Neves', 'AV', DEFAULT_TYPE)} count={0} />
      </Card>
      {/* Série especial repetida: cor e ícone do tipo, risca do clube e pastilha +1. */}
      <Card style={{ top: 22, right: 4, rotate: '10deg' }}>
        <Tile
          sticker={sticker('M3', 'Tiago Moreira', 'MC', 'megacraques')}
          count={2}
          type={type('megacraques')}
          club={CLUB}
        />
      </Card>
      {/* Tenho: gradiente verde na diagonal. */}
      <Card
        big
        style={{ top: 0, left: '50%', translate: '-50% 0' }}
        className="z-10 drop-shadow-[0_18px_24px_var(--color-glow)]"
      >
        <Tile sticker={sticker('10', 'João Pereira', 'MC', DEFAULT_TYPE)} count={1} />
      </Card>
    </div>
  )
}

/** Cromo em ponto grande: o da grelha tem ~66 px; aqui aparece ampliado (o do meio mais). */
function Card({
  big = false,
  style,
  className = '',
  children,
}: {
  big?: boolean
  style: CSSProperties
  className?: string
  children: ReactNode
}) {
  return (
    <div
      style={style}
      className={`pointer-events-none absolute ${big ? 'w-[102px]' : 'w-[90px]'} ${className}`}
    >
      <div className={`w-[66px] origin-top-left ${big ? 'scale-[1.55]' : 'scale-[1.36]'}`}>
        {children}
      </div>
    </div>
  )
}
