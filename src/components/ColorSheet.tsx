import { Check, Palette, Pipette } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { CLUB_COLORS, type SectionPattern } from '../lib/album'
import { badgeColors, hexToHsl, hslToHex, isHex } from '../lib/color'
import { Button } from './Button'
import { Segmented } from './Segmented'
import { Sheet } from './Sheet'
import { ClubBadge, SectionDot } from './ui'

export interface SectionColorValue {
  color: string
  color2?: string
  pattern?: SectionPattern
}

/**
 * Seletor de cor das secções, feito pela app (substitui o seletor nativo do sistema, que no
 * Android aparece em inglês). Painel que sobe de baixo: pré-visualização à esquerda e
 * "Personalizar" à direita; paleta de cores de clubes ou barras de tom, saturação e
 * luminosidade; opção de duas cores com o padrão vertical ou horizontal.
 * Montar só quando está aberto: o rascunho começa sempre no valor atual.
 */
export function ColorSheet({
  label,
  value,
  onApply,
  onClose,
}: {
  /** Sigla da secção, para a pré-visualização. */
  label: string
  value: SectionColorValue
  onApply: (v: SectionColorValue) => void
  onClose: () => void
}) {
  const [color, setColor] = useState(value.color)
  const [color2, setColor2] = useState(value.color2 ?? '#ffffff')
  const [dual, setDual] = useState(!!value.color2)
  const [pattern, setPattern] = useState<SectionPattern>(value.pattern ?? 'v')
  const [slot, setSlot] = useState<'1' | '2'>('1')
  const [custom, setCustom] = useState(false)

  const current = dual && slot === '2' ? color2 : color
  const setCurrent = dual && slot === '2' ? setColor2 : setColor
  const preview = { color, color2: dual ? color2 : undefined, pattern: dual ? pattern : undefined }

  return (
    <Sheet
      open
      onClose={onClose}
      title="Cor da secção"
      footer={
        <div className="flex gap-2">
          <Button onClick={onClose}>Cancelar</Button>
          <Button
            variant="pri"
            onClick={() => {
              onApply(
                dual
                  ? { color, color2, pattern }
                  : { color, color2: undefined, pattern: undefined },
              )
              onClose()
            }}
          >
            {dual ? 'Usar estas cores' : 'Usar esta cor'}
          </Button>
        </div>
      }
    >
      {/* Escolhida à esquerda, Personalizar à direita e em destaque. Fica sempre à vista. */}
      <div className="sticky top-0 z-10 bg-s2 pt-1">
        <div className="flex items-center gap-3 rounded-lg border border-line bg-s1 p-3 shadow-[0_10px_12px_-4px_var(--color-s2)]">
          <ClubBadge
            label={label || 'ABC'}
            {...preview}
            className="h-12 min-w-14 px-2 text-[16px]"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold tracking-wider text-tx3 uppercase">Escolhida</p>
            <p className="truncate font-semibold uppercase">
              {dual ? `${color} · ${color2}` : color}
            </p>
          </div>
          <button
            type="button"
            aria-pressed={custom}
            onClick={() => setCustom(!custom)}
            className="flex h-10 shrink-0 items-center gap-1.5 rounded border border-pri bg-pri/10 px-3 text-[13px] font-bold text-pri"
          >
            {custom ? <Palette size={16} aria-hidden /> : <Pipette size={16} aria-hidden />}
            {custom ? 'Paleta' : 'Personalizar'}
          </button>
        </div>
      </div>

      <label className="mt-3 flex min-h-12 items-center gap-3 rounded-lg border border-line bg-s1 px-3 py-2">
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Duas cores</span>
          <span className="block text-[12px] text-tx2">Para clubes com duas cores</span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={dual}
          onChange={(e) => {
            setDual(e.target.checked)
            setSlot(e.target.checked ? '2' : '1')
          }}
          className="peer sr-only"
        />
        <span
          aria-hidden
          className="relative h-7 w-12 shrink-0 rounded-full bg-s3 transition-colors peer-checked:bg-pri peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-pri after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5"
        />
      </label>

      {dual && (
        <div className="mt-3 flex flex-col gap-3">
          <Segmented
            value={slot}
            onChange={setSlot}
            options={[
              { value: '1', label: <SlotLabel color={color}>Cor 1</SlotLabel> },
              { value: '2', label: <SlotLabel color={color2}>Cor 2</SlotLabel> },
            ]}
          />
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Padrão">
            {(['v', 'h'] as const).map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={pattern === p}
                onClick={() => setPattern(p)}
                className={`flex h-14 items-center gap-3 rounded border px-3 text-left text-[13px] font-semibold ${pattern === p ? 'border-pri bg-pri/10 text-pri' : 'border-line bg-s1 text-tx2'}`}
              >
                <ClubBadge label="" color={color} color2={color2} pattern={p} className="size-8" />
                {p === 'v' ? 'Vertical' : 'Horizontal'}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4">
        {custom ? (
          <CustomColor value={current} onChange={setCurrent} />
        ) : (
          <div className="grid grid-cols-5 gap-3" role="group" aria-label="Cores">
            {CLUB_COLORS.map((c) => {
              const on = c.hex === current.toLowerCase()
              return (
                <button
                  key={c.hex}
                  type="button"
                  aria-label={c.name}
                  aria-pressed={on}
                  onClick={() => setCurrent(c.hex)}
                  className={`mx-auto grid size-11 place-items-center rounded-full border border-tx/25 ${on ? 'ring-2 ring-pri ring-offset-2 ring-offset-s2' : ''}`}
                  style={{ background: c.hex }}
                >
                  {on && (
                    <Check size={20} strokeWidth={3} style={{ color: badgeColors(c.hex).fg }} />
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>
    </Sheet>
  )
}

function SlotLabel({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <SectionDot color={color} className="size-3 border border-line" />
      {children}
    </span>
  )
}

/** Cor à medida: tom, saturação e luminosidade, mais o código (#rrggbb). */
function CustomColor({ value, onChange }: { value: string; onChange: (hex: string) => void }) {
  const [h, s, l] = hexToHsl(value)
  const [code, setCode] = useState(value)
  const [lastValue, setLastValue] = useState(value)
  if (value !== lastValue) {
    // A cor mudou nas barras (ou noutra vaga): o campo do código acompanha.
    setLastValue(value)
    setCode(value)
  }
  const set = (hh: number, ss: number, ll: number) => onChange(hslToHex(hh, ss, ll))
  const bars: { label: string; v: number; max: number; bg: string; on: (n: number) => void }[] = [
    {
      label: 'Tom',
      v: h,
      max: 360,
      bg: `linear-gradient(90deg, ${[0, 60, 120, 180, 240, 300, 360].map((x) => hslToHex(x, Math.max(s, 60), 50)).join(', ')})`,
      on: (n) => set(n, s, l),
    },
    {
      label: 'Saturação',
      v: s,
      max: 100,
      bg: `linear-gradient(90deg, ${hslToHex(h, 0, l)}, ${hslToHex(h, 100, l)})`,
      on: (n) => set(h, n, l),
    },
    {
      label: 'Luminosidade',
      v: l,
      max: 100,
      bg: `linear-gradient(90deg, #000000, ${hslToHex(h, s, 50)}, #ffffff)`,
      on: (n) => set(h, s, n),
    },
  ]
  return (
    <div className="flex flex-col gap-3">
      {bars.map((b) => (
        <label key={b.label} className="flex flex-col gap-1.5">
          <span className="text-[11px] font-bold tracking-wider text-tx3 uppercase">{b.label}</span>
          <input
            type="range"
            min={0}
            max={b.max}
            step={1}
            value={Math.round(b.v)}
            onChange={(e) => b.on(Number(e.target.value))}
            className="cfc-range"
            style={{ background: b.bg }}
          />
        </label>
      ))}
      <label className="flex flex-col gap-1.5">
        <span className="text-[11px] font-bold tracking-wider text-tx3 uppercase">Código</span>
        <input
          value={code}
          maxLength={7}
          spellCheck={false}
          autoCapitalize="none"
          onChange={(e) => {
            const v = e.target.value.trim()
            setCode(v)
            const hex = (v.startsWith('#') ? v : `#${v}`).toLowerCase()
            if (isHex(hex)) onChange(hex)
          }}
          placeholder="#c8102e"
          className="h-12 rounded border border-line bg-s1 px-3 text-[15px] uppercase outline-none placeholder:text-tx3 focus:border-pri"
        />
        <span className="text-[12px] text-tx3">
          Ex.: #C8102E (6 letras ou números depois do #).
        </span>
      </label>
    </div>
  )
}
