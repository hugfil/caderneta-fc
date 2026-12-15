// Cores dos tipos de cromo (Emblema, Megacraques…), partilhadas pelos componentes.
import type { CSSProperties } from 'react'
import type { StickerType } from './album'

/** Cores que se podem dar a um tipo (pensadas para o tema escuro; o claro escurece-as). */
export const TYPE_COLORS = [
  '#fbbf24',
  '#fb923c',
  '#f87171',
  '#f472b6',
  '#a78bfa',
  '#818cf8',
  '#7dd3fc',
  '#2dd4bf',
  '#a3e635',
  '#e2e8f0',
]

/**
 * Cor de um tipo, para usar com a classe `cfc-type` (que dá `--type-ink`). Sem cor própria usa a
 * da app: dourado nos especiais, verde nos outros (estas já têm versão para cada tema).
 */
export function typeStyle(type: Pick<StickerType, 'color' | 'special'> | undefined): CSSProperties {
  if (type?.color) return { '--type-c': type.color } as CSSProperties
  return {
    '--type-ink': type?.special ? 'var(--color-gold)' : 'var(--color-pri)',
  } as CSSProperties
}

/** O tipo destaca-se no cromo? (cor própria ou especial; o Jogador simples não leva marca). */
export function typeMarked(type: Pick<StickerType, 'color' | 'special'> | undefined) {
  return !!type && (type.special || !!type.color)
}
