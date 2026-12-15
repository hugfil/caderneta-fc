import { AlertTriangle, ArrowRight, Check, Delete, Mic, MicOff, Plus, Undo2, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { Toast } from '../components/Toast'
import { Banner } from '../components/ui'
import { useUserData, type Pack } from '../data/context'
import { specialTypeIds, type Sticker, type StickerType } from '../lib/album'
import {
  buildIndex,
  classifyPack,
  lookup,
  pickSpoken,
  summarize,
  summaryText,
  type Classified,
} from '../lib/pack'
import { speechSupported, useSpeech } from '../lib/useSpeech'

const MAX_INPUT = 6
const draftKey = (albumId: string) => `caderneta-fc:saqueta:${albumId}`

function vibrate(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern)
  } catch {
    /* sem vibração */
  }
}

/** Registo rápido de saquetas: "modo foco", sem barra inferior. */
export function Registo() {
  const { album, activeAlbumId, collection, loading, savePack, undoPack } = useUserData()
  const navigate = useNavigate()

  if (loading) {
    return (
      <Shell title="Nova saqueta">
        <div className="mt-4 h-40 animate-pulse rounded-lg bg-s1" />
      </Shell>
    )
  }

  if (!album || !activeAlbumId) {
    return (
      <Shell title="Nova saqueta">
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center text-tx2">
          <p className="max-w-xs">Escolhe primeiro a caderneta que estás a fazer.</p>
          <button
            type="button"
            onClick={() => navigate('/cadernetas')}
            className="inline-flex h-12 items-center rounded bg-pri px-5 font-bold text-on-pri"
          >
            Escolher caderneta
          </button>
        </div>
      </Shell>
    )
  }

  return (
    <PackEditor
      key={activeAlbumId}
      albumId={activeAlbumId}
      albumName={album.name}
      stickers={album.stickers}
      sections={album.sections}
      types={album.types}
      counts={collection?.counts ?? {}}
      savePack={savePack}
      undoPack={undoPack}
    />
  )
}

function Shell({
  title,
  subtitle,
  right,
  children,
}: {
  title: string
  subtitle?: string
  right?: ReactNode
  children: ReactNode
}) {
  return (
    <main className="mx-auto flex h-dvh max-w-xl flex-col px-4 pt-[env(safe-area-inset-top)] pb-[max(env(safe-area-inset-bottom),12px)]">
      <header className="flex h-14 shrink-0 items-center justify-between gap-2">
        <Link
          to="/"
          aria-label="Fechar"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-s1 text-tx"
        >
          <X size={22} />
        </Link>
        <div className="min-w-0 text-center">
          <h1 className="font-d text-[18px] leading-none font-bold tracking-[.03em] uppercase">
            {title}
          </h1>
          {subtitle && <p className="truncate text-[12px] text-tx2">{subtitle}</p>}
        </div>
        <div className="flex size-11 shrink-0 justify-end">{right}</div>
      </header>
      {children}
    </main>
  )
}

function PackEditor({
  albumId,
  albumName,
  stickers,
  sections,
  types,
  counts,
  savePack,
  undoPack,
}: {
  albumId: string
  albumName: string
  stickers: Sticker[]
  sections: { id: string; name: string }[]
  types: StickerType[]
  counts: Record<string, number>
  savePack: (numbers: string[], summary: ReturnType<typeof summarize>) => Pack | null
  undoPack: (pack: Pick<Pack, 'id' | 'numbers'>) => void
}) {
  const index = useMemo(() => buildIndex({ stickers }), [stickers])
  const sectionName = useMemo(() => new Map(sections.map((s) => [s.id, s.name])), [sections])

  // Saqueta em curso: fica guardada no telemóvel se se fechar o ecrã a meio.
  const [numbers, setNumbers] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(draftKey(albumId))
      const list = raw ? (JSON.parse(raw) as unknown) : []
      return Array.isArray(list) ? list.filter((n): n is string => typeof n === 'string') : []
    } catch {
      return []
    }
  })
  useEffect(() => {
    try {
      if (numbers.length) localStorage.setItem(draftKey(albumId), JSON.stringify(numbers))
      else localStorage.removeItem(draftKey(albumId))
    } catch {
      /* armazenamento indisponível */
    }
  }, [albumId, numbers])

  const [input, setInput] = useState('')
  const [dupWarn, setDupWarn] = useState<string | null>(null)
  const [voiceMiss, setVoiceMiss] = useState<string[]>([])
  /** O que o ditado ouviu por último (mostrado uns segundos, para se perceber um engano). */
  const [heard, setHeard] = useState<{ text: string; numbers: string[] } | null>(null)
  useEffect(() => {
    if (!heard) return
    const t = setTimeout(() => setHeard(null), 6000)
    return () => clearTimeout(t)
  }, [heard])
  const [toast, setToast] = useState<
    { kind: 'saved'; pack: Pack; text: string } | { kind: 'undone' } | null
  >(null)

  const packStickers = useMemo(
    () => numbers.map((n) => index.byKey.get(n.toUpperCase())).filter((s): s is Sticker => !!s),
    [numbers, index],
  )
  const specialTypes = useMemo(() => specialTypeIds({ types }), [types])
  const items = useMemo(
    () => classifyPack(packStickers, counts, specialTypes),
    [packStickers, counts, specialTypes],
  )
  const found = lookup(input, index)

  // Quantos já tenho do cromo que estou a escrever (caderneta + esta saqueta).
  const haveNow = (n: string) => (counts[n] ?? 0) + numbers.filter((x) => x === n).length

  // Funções que leem o estado atual sem refazer os listeners a cada tecla.
  const state = useRef({ numbers, input, dupWarn, index })
  useEffect(() => {
    state.current = { numbers, input, dupWarn, index }
  })

  const push = useCallback(
    (n: string) => {
      const isNew = (counts[n] ?? 0) === 0 && !state.current.numbers.includes(n)
      vibrate(isNew ? 15 : 8)
      setNumbers((list) => [...list, n])
    },
    [counts],
  )

  const add = useCallback(() => {
    const { input: value, numbers: list, dupWarn: warned, index: idx } = state.current
    const r = lookup(value, idx)
    if (r.state !== 'exact') {
      if (r.state !== 'empty') vibrate([30, 40, 30])
      return
    }
    const n = r.sticker.n
    // Repetido na mesma saqueta: avisa e só adiciona se se carregar outra vez.
    if (list.includes(n) && warned !== n) {
      setDupWarn(n)
      vibrate([20, 30, 20])
      return
    }
    push(n)
    setInput('')
    setDupWarn(null)
  }, [push])

  const type = useCallback((ch: string) => {
    setDupWarn(null)
    setVoiceMiss([])
    setInput((v) => (v.length >= MAX_INPUT ? v : v + ch))
  }, [])
  const backspace = useCallback(() => {
    setDupWarn(null)
    setInput((v) => v.slice(0, -1))
  }, [])

  const remove = (i: number) => {
    setNumbers((list) => list.filter((_, j) => j !== i))
    setDupWarn(null)
  }

  const save = () => {
    if (items.length === 0) return
    const summary = summarize(items)
    const pack = savePack(
      items.map((it) => it.sticker.n),
      summary,
    )
    if (!pack) return
    vibrate([15, 60, 15])
    setNumbers([])
    setInput('')
    setDupWarn(null)
    setVoiceMiss([])
    setToast({ kind: 'saved', pack, text: summaryText(summary) })
  }

  // Teclado físico (computador ou teclado Bluetooth): números, letras dos especiais, Enter e apagar.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (/^[0-9a-zA-Z]$/.test(e.key)) {
        e.preventDefault()
        type(e.key.toUpperCase())
      } else if (e.key === 'Backspace') {
        e.preventDefault()
        backspace()
      } else if (e.key === 'Enter') {
        e.preventDefault()
        add()
      } else if (e.key === 'Escape') {
        setInput('')
        setDupWarn(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [type, backspace, add])

  // Ditado: cada número reconhecido entra logo na saqueta (repetidos incluídos).
  const speech = useSpeech(
    useCallback(
      (alts: string[]) => {
        const misses: string[] = []
        const best = pickSpoken(alts, state.current.index)
        setHeard(best)
        for (const said of best.numbers) {
          const r = lookup(said, state.current.index)
          if (r.state === 'exact') push(r.sticker.n)
          else misses.push(said)
        }
        setVoiceMiss(misses)
      },
      [push],
    ),
  )

  const invalid = found.state === 'invalid'
  const last = items.at(-1)

  return (
    <Shell
      title="Nova saqueta"
      subtitle={albumName}
      right={
        speechSupported ? (
          <button
            type="button"
            onClick={speech.toggle}
            aria-label={speech.listening ? 'Parar o ditado' : 'Ditado por voz'}
            aria-pressed={speech.listening}
            className={`grid size-11 place-items-center rounded-full ${speech.listening ? 'animate-pulse bg-pri text-on-pri' : 'bg-s1 text-tx'}`}
          >
            {speech.listening ? <MicOff size={20} /> : <Mic size={20} />}
          </button>
        ) : null
      }
    >
      <div className="flex min-h-0 flex-1 flex-col">
        {/* Saqueta em fichas compactas */}
        <div className="mt-2 mb-2 flex items-center justify-between">
          <span className="text-[11px] font-bold tracking-wider text-tx3 uppercase">
            Nesta saqueta
          </span>
          <span className="inline-flex h-[22px] items-center rounded-full bg-s2 px-2 text-[11px] font-bold text-tx2 uppercase">
            {items.length} {items.length === 1 ? 'cromo' : 'cromos'}
          </span>
        </div>
        <div className="flex max-h-[30dvh] min-h-[38px] flex-wrap content-start gap-1.5 overflow-y-auto">
          {items.length === 0 ? (
            <p className="text-[13px] text-tx3">
              Escreve o número de cada cromo e carrega em +.
              {speechSupported && ' Ou toca no microfone e dita os números.'}
            </p>
          ) : (
            items.map((it, i) => <Chip key={i} item={it} onRemove={() => remove(i)} />)
          )}
        </div>

        {last && (
          <div className="mt-3 flex items-center gap-3 rounded-lg border border-pri/35 bg-[linear-gradient(90deg,color-mix(in_srgb,var(--color-pri)_10%,transparent),var(--color-s1)_70%)] p-2.5">
            <span
              className={`grid h-[52px] w-11 shrink-0 place-items-center rounded-[10px] border bg-s2 font-d text-[18px] font-bold ${last.special ? 'border-gold text-gold' : 'border-tx/12'}`}
            >
              {last.sticker.n}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{last.sticker.name || `Cromo ${last.sticker.n}`}</p>
              <p className="line-clamp-2 text-[12px] text-tx2">
                {[last.sticker.section, last.sticker.pos].filter(Boolean).join(' · ')}
                {' · '}
                {last.kind === 'new' ? (
                  <b className={last.special || last.rare ? 'text-gold' : 'text-pri'}>
                    {last.special ? 'Especial novo!' : last.rare ? 'Raro!' : 'Novo!'} Vai para a
                    caderneta
                  </b>
                ) : (
                  <b className="text-cyan">Repetido, ficas com {last.after}</b>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => remove(items.length - 1)}
              aria-label={`Remover o ${last.sticker.n}`}
              className="grid size-11 shrink-0 place-items-center rounded-full text-tx2"
            >
              <Undo2 size={18} />
            </button>
          </div>
        )}

        <div className="mt-auto pt-3">
          {/* Visor com pré-visualização */}
          <div
            className={`flex h-16 items-center gap-1 rounded-lg border bg-s1 px-4 ${invalid ? 'border-red' : 'border-pri/40'}`}
            aria-live="polite"
          >
            <span className={`font-d text-[28px] font-bold ${invalid ? 'text-red' : 'text-tx3'}`}>
              #
            </span>
            <span
              className={`font-d text-[40px] leading-none font-bold ${invalid ? 'text-red' : 'text-tx'}`}
            >
              {input}
              {!invalid && (
                <span className="ml-0.5 inline-block h-8 w-[3px] animate-pulse bg-pri align-[-4px]" />
              )}
            </span>
            <div className="ml-auto min-w-0 text-right text-[12px]">
              {found.state === 'exact' && (
                <>
                  <p className="truncate font-bold">
                    {found.sticker.name || `Cromo ${found.sticker.n}`}
                  </p>
                  <p className="truncate text-tx2">
                    {found.sticker.section}
                    {' · '}
                    {haveNow(found.sticker.n) > 0 ? (
                      <span className="text-cyan">já tens {haveNow(found.sticker.n)}</span>
                    ) : (
                      <span className="text-pri">em falta</span>
                    )}
                  </p>
                </>
              )}
              {invalid && <AlertTriangle size={24} className="text-red" />}
            </div>
          </div>
          <p
            className={`mx-0.5 mt-1.5 mb-2 min-h-[18px] text-[12px] ${invalid ? 'text-red' : 'text-tx3'}`}
          >
            {invalid
              ? `O #${input} não existe nesta caderneta (${index.rangeLabel}).`
              : found.state === 'exact'
                ? `${sectionName.get(found.sticker.section) ?? found.sticker.section}${found.sticker.pos ? ` · ${found.sticker.pos}` : ''}`
                : 'A pré-visualização aparece enquanto escreves.'}
          </p>

          {dupWarn && (
            <div className="mb-2">
              <Banner tone="info" icon={<AlertTriangle size={16} />}>
                O #{dupWarn} já está nesta saqueta. Toca em <b>+</b> outra vez se saiu repetido na
                mesma saqueta.
              </Banner>
            </div>
          )}
          {speech.error && (
            <div className="mb-2">
              <Banner tone="warn" icon={<MicOff size={16} />}>
                {speech.error}
              </Banner>
            </div>
          )}
          {voiceMiss.length > 0 && (
            <div className="mb-2">
              <Banner tone="warn" icon={<AlertTriangle size={16} />}>
                Não encontrei {voiceMiss.map((n) => `#${n}`).join(', ')} nesta caderneta.
              </Banner>
            </div>
          )}
          {speech.listening && !speech.error && (
            <p
              className="mb-2 flex flex-wrap items-center justify-center gap-x-1.5 text-center text-[12px] leading-5 font-semibold text-pri"
              aria-live="polite"
            >
              {heard ? (
                <>
                  <span>
                    Ouvi: <span className="text-tx">«{heard.text}»</span>
                  </span>
                  {heard.numbers.length > 0 && (
                    <>
                      <ArrowRight size={14} strokeWidth={2.5} aria-label="deu" />
                      <span>{heard.numbers.map((n) => `#${n}`).join(' ')}</span>
                    </>
                  )}
                </>
              ) : (
                'A ouvir… diz os números um a um.'
              )}
            </p>
          )}

          {index.prefixes.length > 0 && (
            <div className="mb-2 flex gap-2">
              {index.prefixes.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => type(p)}
                  className="h-10 min-w-14 rounded border border-gold/40 bg-s1 px-3 font-d text-[20px] font-bold text-gold"
                >
                  {p}
                </button>
              ))}
            </div>
          )}

          <Keypad
            onDigit={type}
            onBackspace={backspace}
            onClear={() => setInput('')}
            onAdd={add}
            canAdd={found.state === 'exact'}
          />

          <button
            type="button"
            onClick={save}
            disabled={items.length === 0}
            className="mt-3 flex h-[52px] w-full items-center justify-center gap-2 rounded border border-pri/40 bg-s2 text-[15px] font-bold text-pri transition-transform active:scale-[.98] disabled:border-line disabled:text-tx3"
          >
            <Check size={20} />
            Guardar saqueta
            {items.length > 0 && ` · ${items.length} ${items.length === 1 ? 'cromo' : 'cromos'}`}
          </button>
        </div>
      </div>

      {toast?.kind === 'saved' && (
        <Toast
          key={toast.pack.id}
          position="top-[calc(env(safe-area-inset-top)+60px)]"
          title="Saqueta guardada"
          detail={toast.text}
          action="Desfazer"
          onAction={() => {
            undoPack(toast.pack)
            setTimeout(() => setToast({ kind: 'undone' }))
          }}
          onClose={() => setToast((t) => (t?.kind === 'saved' ? null : t))}
        />
      )}
      {toast?.kind === 'undone' && (
        <Toast
          position="top-[calc(env(safe-area-inset-top)+60px)]"
          title="Saqueta desfeita"
          tone="info"
          duration={3000}
          onClose={() => setToast((t) => (t?.kind === 'undone' ? null : t))}
        />
      )}
    </Shell>
  )
}

function Chip({ item, onRemove }: { item: Classified; onRemove: () => void }) {
  const { sticker, kind, special, rare, after } = item
  const tone =
    kind === 'dup'
      ? 'border-cyan/30 bg-cyan/10 text-cyan'
      : special || rare
        ? 'border-gold/45 bg-gold/12 text-gold'
        : 'border-pri/35 bg-pri/10 text-pri'
  const label = kind === 'dup' ? `+${after - 1}` : special ? 'Especial' : rare ? 'Raro!' : 'Novo'
  return (
    <button
      type="button"
      onClick={onRemove}
      className={`inline-flex h-[34px] items-center gap-1.5 rounded-full border pr-2.5 pl-1 text-[11px] font-bold uppercase ${tone}`}
    >
      <span className="grid h-[26px] min-w-[26px] place-items-center rounded-full bg-bg/60 px-1.5 font-d text-[16px] text-tx">
        {sticker.n}
      </span>{' '}
      {label}
      <span className="sr-only">
        {kind === 'dup' ? `: repetido, ficas com ${after}` : ''}. Tocar para remover
      </span>
    </button>
  )
}

function Keypad({
  onDigit,
  onBackspace,
  onClear,
  onAdd,
  canAdd,
}: {
  onDigit: (d: string) => void
  onBackspace: () => void
  onClear: () => void
  onAdd: () => void
  canAdd: boolean
}) {
  // Manter apagar carregado limpa tudo.
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null)
  const key =
    'grid h-14 place-items-center rounded-[14px] font-d text-[28px] font-bold transition-transform select-none active:scale-95'
  const plain = `${key} border border-line bg-s2`
  return (
    <div className="grid grid-cols-3 gap-2">
      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
        <button key={d} type="button" className={plain} onClick={() => onDigit(d)}>
          {d}
        </button>
      ))}
      <button
        type="button"
        aria-label="Apagar (manter carregado para limpar)"
        className={`${key} border border-line bg-s1 text-tx2`}
        onClick={onBackspace}
        onPointerDown={() => {
          hold.current = setTimeout(() => {
            onClear()
            vibrate(20)
          }, 500)
        }}
        onPointerUp={() => hold.current && clearTimeout(hold.current)}
        onPointerLeave={() => hold.current && clearTimeout(hold.current)}
        onContextMenu={(e) => e.preventDefault()}
      >
        <Delete size={26} />
      </button>
      <button type="button" className={plain} onClick={() => onDigit('0')}>
        0
      </button>
      <button
        type="button"
        aria-label="Adicionar à saqueta"
        className={`${key} border border-transparent bg-pri text-on-pri disabled:border-line disabled:bg-transparent disabled:text-tx3`}
        onClick={onAdd}
        disabled={!canAdd}
      >
        <Plus size={30} strokeWidth={2.6} />
      </button>
    </div>
  )
}
