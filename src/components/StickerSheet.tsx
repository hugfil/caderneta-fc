import { ChevronLeft, ChevronRight, Minus, Plus, X } from 'lucide-react'
import type { Album, Counts, Sticker } from '../lib/album'
import { emblemLogo } from '../lib/album'
import { Sheet } from './Sheet'
import { Tile } from './Tile'
import { TypeIcon } from './TypeIcon'
import { typeMarked, typeStyle } from '../lib/typeStyle'
import { Badge } from './ui'

const RARITY = ['', 'Raro', 'Muito raro']

/** Ficha do cromo: − / + de 48 px e setas para o anterior/seguinte sem fechar. */
export function StickerSheet({
  album,
  list,
  index,
  counts,
  onIndex,
  onClose,
  onCount,
}: {
  album: Album
  list: Sticker[]
  index: number | null
  counts: Counts
  onIndex: (i: number) => void
  onClose: () => void
  onCount: (n: string, v: number) => void
}) {
  const sticker = index !== null ? list[index] : undefined
  if (!sticker)
    return (
      <Sheet open={false} onClose={onClose}>
        {null}
      </Sheet>
    )

  const count = counts[sticker.n] ?? 0
  const section = album.sections.find((s) => s.id === sticker.section)
  const type = album.types.find((t) => t.id === sticker.type)
  const sub = [sticker.pos, section?.name].filter(Boolean).join(' · ')
  const summary =
    count === 0
      ? 'Em falta'
      : count === 1
        ? '1 colado'
        : `1 colado + ${count - 1} repetido${count > 2 ? 's' : ''}`

  return (
    <Sheet open onClose={onClose} label={`Cromo ${sticker.n}`}>
      <div className="flex items-start gap-3">
        {/* Espaço em cima e à direita para a pastilha "+N" não ficar cortada pelo scroll. */}
        <div className="pointer-events-none pt-2 pr-1">
          <Tile
            sticker={sticker}
            count={count}
            size="lg"
            type={type}
            club={type?.place === 'own' ? section : undefined}
            logo={emblemLogo(album, sticker)}
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-d text-[24px] leading-[1.05] font-bold uppercase">
            {sticker.name || `Cromo ${sticker.n}`}
          </p>
          {sub && <p className="text-[13px] text-tx2">{sub}</p>}
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {count > 1 && (
              <Badge tone="cyan">
                {count - 1} repetido{count > 2 ? 's' : ''}
              </Badge>
            )}
            {count === 0 && <Badge>Em falta</Badge>}
            {type && typeMarked(type) && (
              <span
                style={typeStyle(type)}
                className="cfc-type inline-flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--type-ink)_14%,transparent)] px-2 py-0.5 text-[12px] font-semibold text-[var(--type-ink)]"
              >
                <TypeIcon icon={type.icon} size={12} strokeWidth={2.4} />
                {type.name}
              </span>
            )}
            {sticker.rarity > 0 && <Badge tone="gold">{RARITY[sticker.rarity]}</Badge>}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="grid size-10 shrink-0 place-items-center rounded-full bg-s1 text-tx2"
        >
          <X size={20} />
        </button>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-line bg-s1 p-4">
        <div>
          <p className="font-bold">Quantos tens?</p>
          <p className="text-[12px] text-tx2">{summary}</p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Menos um"
            disabled={count === 0}
            onClick={() => onCount(sticker.n, count - 1)}
            className="grid size-12 place-items-center rounded bg-s3 text-tx disabled:opacity-40"
          >
            <Minus size={22} />
          </button>
          <span className="w-10 text-center font-d text-[34px] font-bold" aria-live="polite">
            {count}
          </span>
          <button
            type="button"
            aria-label="Mais um"
            onClick={() => onCount(sticker.n, count + 1)}
            className="grid size-12 place-items-center rounded bg-pri text-on-pri"
          >
            <Plus size={22} />
          </button>
        </div>
      </div>

      <div className="mt-4 flex gap-2">
        <button
          type="button"
          aria-label="Cromo anterior"
          disabled={index === 0}
          onClick={() => onIndex(index! - 1)}
          className="grid h-12 w-14 place-items-center rounded border border-line bg-s1 disabled:opacity-40"
        >
          <ChevronLeft size={22} />
        </button>
        <span className="flex flex-1 items-center justify-center text-[12px] text-tx3">
          {index! + 1} de {list.length}
        </span>
        <button
          type="button"
          aria-label="Cromo seguinte"
          disabled={index === list.length - 1}
          onClick={() => onIndex(index! + 1)}
          className="grid h-12 w-14 place-items-center rounded border border-line bg-s1 disabled:opacity-40"
        >
          <ChevronRight size={22} />
        </button>
      </div>
    </Sheet>
  )
}
