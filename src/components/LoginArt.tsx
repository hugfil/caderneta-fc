import type { CSSProperties, ReactNode } from 'react'
import { DEFAULT_TYPE, defaultTypes, type Section, type Sticker } from '../lib/album'
import { Tile } from './Tile'
import bragaLogo from '../assets/sc-braga.webp'

const TYPES = defaultTypes()
const type = (id: string) => TYPES.find((t) => t.id === id)

/** Cores do SC Braga, para a risca de cor dos cromos. */
const BRAGA: Section = {
  id: 'SCB',
  name: 'SC Braga',
  color: '#d4001a',
  color2: '#ffffff',
  pattern: 'v',
  range: null,
}

/** A mesma risca de duas cores, em cinzentos, para o cromo em falta. */
const NEUTRAL: Section = {
  id: 'SCB',
  name: 'SC Braga',
  color: '#64748b',
  color2: '#cbd5e1',
  pattern: 'v',
  range: null,
}

const sticker = (n: string, name: string, pos: string, t: string): Sticker => ({
  n,
  name,
  pos,
  section: 'SCB',
  type: t,
  rarity: 0,
})

/**
 * Ilustração da página de entrada: um leque de três cromos do SC Braga desenhados com o próprio
 * cromo da grelha (components/Tile.tsx), para ficar sempre igual ao da caderneta, todos do mesmo
 * tamanho e na proporção de um cromo real. Em falta (Moutinho, com a coroa e a risca sem cor), o emblema com brilho holográfico
 * e o Ricardo Horta colado e repetido, no verde de um cromo normal (com a estrela e a risca do
 * clube), para não ficar dourado como o emblema. Decorativa: fora da acessibilidade e do foco.
 */
export function LoginArt({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden
      inert
      className={`relative mx-auto h-[156px] w-full max-w-[310px] ${className}`}
    >
      <Card style={{ top: 18, left: 'calc(50% - 137px)', rotate: '-10deg' }}>
        <Tile
          sticker={sticker('8', 'João Moutinho', 'MC', DEFAULT_TYPE)}
          count={0}
          club={NEUTRAL}
          icon="crown"
          tall
        />
      </Card>
      <Card style={{ top: 18, right: 'calc(50% - 137px)', rotate: '10deg' }}>
        <Tile
          sticker={sticker('21', 'Ricardo Horta', 'MO', DEFAULT_TYPE)}
          count={2}
          club={BRAGA}
          icon="star"
          tall
        />
      </Card>
      <Card
        style={{ top: 0, left: '50%', translate: '-50% 0' }}
        className="cfc-float z-10 drop-shadow-[0_18px_24px_var(--color-glow)]"
      >
        <div className="relative overflow-hidden rounded-[10px]">
          <Tile
            sticker={sticker('1', 'SC Braga', 'SCB', 'emblema')}
            count={1}
            type={type('emblema')}
            logo={bragaLogo}
            club={BRAGA}
            tall
          />
          <span className="cfc-holo pointer-events-none absolute inset-0" />
        </div>
      </Card>
    </div>
  )
}

/** Cromo da grelha (66 px) ampliado: os três com o mesmo tamanho. */
function Card({
  style,
  className = '',
  children,
}: {
  style: CSSProperties
  className?: string
  children: ReactNode
}) {
  return (
    <div style={style} className={`pointer-events-none absolute w-[92px] ${className}`}>
      <div className="w-[66px] origin-top-left scale-[1.394]">{children}</div>
    </div>
  )
}
