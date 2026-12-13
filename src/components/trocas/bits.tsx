import { Star } from 'lucide-react'
import type { Sticker } from '../../lib/album'
import { initials } from '../../lib/trades'

export function Avatar({ name, photoURL }: { name: string; photoURL?: string | null }) {
  return photoURL ? (
    <img
      src={photoURL}
      alt=""
      referrerPolicy="no-referrer"
      className="size-10 shrink-0 rounded-full object-cover"
    />
  ) : (
    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-s3 font-d text-[16px] font-bold">
      {initials(name)}
    </span>
  )
}

export type ChipTone = 'get' | 'give'

const toneOn: Record<ChipTone, string> = {
  get: 'border-pri/60 bg-pri/12 text-pri',
  give: 'border-cyan/60 bg-cyan/12 text-cyan',
}

/** Número de um cromo, nas cores das trocas (verde = recebes, ciano = dás). */
export function NumChip({
  n,
  tone,
  sticker,
  on = true,
  faded = false,
  onClick,
}: {
  n: string
  tone: ChipTone
  sticker?: Sticker
  on?: boolean
  faded?: boolean
  onClick?: () => void
}) {
  const special = !!sticker && (sticker.rarity > 0 || sticker.type !== '')
  const cls = `inline-flex h-9 min-w-11 items-center justify-center gap-1 rounded-[10px] border px-2 font-d text-[16px] font-bold ${
    on ? toneOn[tone] : 'border-line bg-s1 text-tx2'
  } ${faded ? 'opacity-55' : ''}`
  const body = (
    <>
      {special && <Star size={12} className="text-gold" fill="currentColor" />}
      {n}
    </>
  )
  return onClick ? (
    <button type="button" onClick={onClick} aria-pressed={on} title={sticker?.name} className={cls}>
      {body}
    </button>
  ) : (
    <span className={cls} title={sticker?.name}>
      {body}
    </span>
  )
}

/** Lista curta de números (mostra os primeiros e "+N"). */
export function NumRow({
  numbers,
  tone,
  byN,
  max = 4,
}: {
  numbers: string[]
  tone: ChipTone
  byN?: Map<string, Sticker>
  max?: number
}) {
  const shown = numbers.slice(0, max)
  return (
    <div className="flex flex-wrap gap-1.5">
      {shown.map((n) => (
        <NumChip key={n} n={n} tone={tone} sticker={byN?.get(n)} />
      ))}
      {numbers.length > max && (
        <span className="inline-flex h-9 items-center rounded-[10px] border border-line px-2 text-[13px] font-bold text-tx2">
          +{numbers.length - max}
        </span>
      )}
      {numbers.length === 0 && <span className="text-[13px] text-tx3">Nada</span>}
    </div>
  )
}

/** "Recebes / Dás" lado a lado. */
export function GiveGet({
  receive,
  give,
  byN,
  max,
}: {
  receive: string[]
  give: string[]
  byN?: Map<string, Sticker>
  max?: number
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="min-w-0 flex-1">
        <p className="mb-1.5 text-[11px] font-bold tracking-wider text-pri uppercase">
          Recebes {receive.length > 0 && `(${receive.length})`}
        </p>
        <NumRow numbers={receive} tone="get" byN={byN} max={max} />
      </div>
      <div className="w-px self-stretch bg-line" />
      <div className="min-w-0 flex-1">
        <p className="mb-1.5 text-[11px] font-bold tracking-wider text-cyan uppercase">
          Dás {give.length > 0 && `(${give.length})`}
        </p>
        <NumRow numbers={give} tone="give" byN={byN} max={max} />
      </div>
    </div>
  )
}
