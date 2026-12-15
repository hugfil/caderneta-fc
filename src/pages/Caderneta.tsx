import { BookOpen, CircleCheck, Search, SearchX, Star, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Segmented } from '../components/Segmented'
import { StickerSheet } from '../components/StickerSheet'
import { Tile } from '../components/Tile'
import { TypeIcon } from '../components/TypeIcon'
import { typeMarked, typeStyle } from '../lib/typeStyle'
import { Bar, ClubBadge, EmptyState, SectionDot } from '../components/ui'
import { useUserData } from '../data/context'
import {
  emblemLogo,
  albumGroups,
  isSpecial,
  norm,
  progress,
  rangeLabel,
  typeMap,
  type Sticker,
  type StickerType,
} from '../lib/album'

type Filter = 'all' | 'missing' | 'dups'
const FILTERS: Filter[] = ['all', 'missing', 'dups']

/**
 * Acerta a fila de chips para o chip do clube atual ficar à vista. Só se chama quando o scroll
 * da página para (a meio, mexer a fila dava saltos para os lados no telemóvel) ou ao tocar num chip.
 * Só mexe quando o chip não está todo à vista, e só o necessário.
 */
function alignChips(row: HTMLElement | null, id: string | null) {
  const chip = id ? row?.querySelector<HTMLElement>(`[data-sec="${CSS.escape(id)}"]`) : null
  if (!row || !chip) return
  const left = chip.offsetLeft - 16
  const right = chip.offsetLeft + chip.offsetWidth + 32 - row.clientWidth
  let target: number | null = null
  if (row.scrollLeft > left) target = left
  else if (row.scrollLeft < right) target = right
  if (target === null) return
  slideRow(row, target)
}

/** Desliza a fila até `to` com uma animação própria (o scroll suave do browser falhava no Android). */
function slideRow(row: HTMLElement, to: number) {
  const from = row.scrollLeft
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduce || Math.abs(to - from) < 2) {
    row.scrollLeft = to
    return
  }
  const id = String(Math.random())
  row.dataset.slide = id
  const start = performance.now()
  const duration = 350
  const step = (now: number) => {
    if (row.dataset.slide !== id) return // outra animação tomou conta
    const t = Math.min(1, (now - start) / duration)
    const ease = 1 - (1 - t) ** 3
    row.scrollLeft = from + (to - from) * ease
    if (t < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

export function Caderneta() {
  const { loading, album, collection, setCount, activeAlbumId } = useUserData()
  // Filtros no endereço (?f=missing|dups, ?esp=1, ?sec=SLB): o Início abre a caderneta já filtrada.
  const [params, setParams] = useSearchParams()
  const f = params.get('f') as Filter | null
  const filter: Filter = f && FILTERS.includes(f) ? f : 'all'
  const onlySpecials = params.get('esp') === '1'
  const jumpSection = params.get('sec')
  const setParam = (key: string, value: string | null) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value === null) next.delete(key)
        else next.set(key, value)
        return next
      },
      { replace: true },
    )
  const setFilter = (v: Filter) => setParam('f', v === 'all' ? null : v)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  // A ficha navega numa cópia da lista feita ao abrir: assim o cromo não "foge" ao mudar o filtro.
  const [sheet, setSheet] = useState<{ list: Sticker[]; index: number } | null>(null)

  // Clube à vista: o chip dele fica marcado e a fila de chips acompanha.
  const [current, setCurrent] = useState<string | null>(null)
  const chipsRef = useRef<HTMLDivElement>(null)
  // Chip tocado: fica marcado mesmo que a página não consiga levar a secção ao topo (as últimas).
  // Solta-se quando a pessoa volta a fazer scroll ela própria.
  const pinned = useRef<string | null>(null)
  const currentRef = useRef<string | null>(null)

  const counts = useMemo(() => collection?.counts ?? {}, [collection])
  const groups = useMemo(() => (album ? albumGroups(album) : []), [album])
  const types = useMemo(() => (album ? typeMap(album) : new Map()), [album])
  const clubs = useMemo(() => new Map(album?.sections.map((s) => [s.id, s])), [album])
  const total = useMemo(() => progress(album?.stickers ?? [], counts), [album, counts])

  const visible = useMemo(() => {
    const q = norm(query)
    return groups
      .map((g) => ({
        ...g,
        progress: progress(g.stickers, counts),
        shown: g.stickers.filter((s) => {
          const c = counts[s.n] ?? 0
          if (filter === 'missing' && c > 0) return false
          if (filter === 'dups' && c < 2) return false
          if (onlySpecials && !isSpecial(types, s)) return false
          if (!q) return true
          return (
            norm(s.n).startsWith(q) ||
            norm(s.name).includes(q) ||
            norm(s.section) === q ||
            (g.kind === 'type' && norm(g.name).includes(q))
          )
        }),
      }))
      .filter((g) => g.shown.length > 0 || (filter === 'all' && !q && !onlySpecials))
  }, [groups, types, counts, filter, query, onlySpecials])

  // Vindo de "Por clube" no Início: salta para a secção e limpa o parâmetro.
  useEffect(() => {
    if (!jumpSection || loading || !album) return
    const el = document.getElementById(`sec-${jumpSection}`)
    if (el) el.scrollIntoView({ block: 'start' })
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('sec')
        return next
      },
      { replace: true },
    )
  }, [jumpSection, loading, album, setParams])

  const sectionIds = visible.map((g) => g.key).join('|')
  useEffect(() => {
    const ids = sectionIds ? sectionIds.split('|') : []
    let frame = 0
    function update() {
      frame = 0
      if (pinned.current) {
        setCurrent(pinned.current)
        return
      }
      // A secção atual é a última cujo topo já passou por baixo do cabeçalho e dos chips.
      const line = (chipsRef.current?.getBoundingClientRect().bottom ?? 0) + 24
      let id: string | null = ids[0] ?? null
      for (const sid of ids) {
        const el = document.getElementById(`sec-${sid}`)
        if (el && el.getBoundingClientRect().top <= line) id = sid
      }
      setCurrent(id)
    }
    let idle = 0
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
      clearTimeout(idle)
      idle = window.setTimeout(() => alignChips(chipsRef.current, currentRef.current), 200)
    }
    const unpin = () => {
      pinned.current = null
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    window.addEventListener('wheel', unpin, { passive: true })
    window.addEventListener('touchmove', unpin, { passive: true })
    window.addEventListener('keydown', unpin)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      window.removeEventListener('wheel', unpin)
      window.removeEventListener('touchmove', unpin)
      window.removeEventListener('keydown', unpin)
      if (frame) cancelAnimationFrame(frame)
      clearTimeout(idle)
    }
  }, [sectionIds])

  useEffect(() => {
    currentRef.current = current
  }, [current])

  if (loading) return <Skeleton />

  if (!activeAlbumId || !album) {
    return (
      <EmptyState icon={<BookOpen size={26} />} title="Sem caderneta">
        <p>
          {activeAlbumId
            ? 'A caderneta que tinhas escolhida já não está disponível.'
            : 'Escolhe a caderneta que estás a fazer para começar.'}
        </p>
        <Link
          to="/cadernetas"
          className="mt-4 inline-flex h-12 items-center rounded bg-pri px-5 font-bold text-on-pri"
        >
          Escolher caderneta
        </Link>
      </EmptyState>
    )
  }

  const flat = visible.flatMap((g) => g.shown)

  function open(s: Sticker) {
    setSheet({ list: flat, index: flat.indexOf(s) })
  }

  function jumpTo(id: string) {
    pinned.current = id
    currentRef.current = id
    setCurrent(id)
    alignChips(chipsRef.current, id)
    document.getElementById(`sec-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <section>
      <div className="flex items-center gap-2">
        {searchOpen ? (
          <div className="flex h-11 flex-1 items-center gap-2 rounded border border-pri bg-s1 px-3">
            <Search size={18} className="text-tx3" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Número, nome ou sigla do clube"
              aria-label="Pesquisar cromos"
              className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-tx3"
            />
            <button
              type="button"
              aria-label="Fechar pesquisa"
              onClick={() => {
                setQuery('')
                setSearchOpen(false)
              }}
              className="text-tx2"
            >
              <X size={18} />
            </button>
          </div>
        ) : (
          <>
            <div className="min-w-0 flex-1">
              <h1 className="truncate font-d text-[26px] leading-none font-bold uppercase">
                {album.name}
              </h1>
              <p className="text-[12px] text-tx2">
                {total.have} de {total.total} · {total.pct}%
              </p>
            </div>
            <button
              type="button"
              aria-label="Só especiais"
              aria-pressed={onlySpecials}
              onClick={() => setParam('esp', onlySpecials ? null : '1')}
              className={`grid size-10 place-items-center rounded-full border ${onlySpecials ? 'border-gold bg-gold/14 text-gold' : 'border-line bg-s1 text-tx'}`}
            >
              <Star size={20} fill={onlySpecials ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              aria-label="Pesquisar"
              onClick={() => setSearchOpen(true)}
              className="grid size-10 place-items-center rounded-full border border-line bg-s1 text-tx"
            >
              <Search size={20} />
            </button>
          </>
        )}
      </div>

      <Segmented
        className="mt-3"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'Todos' },
          { value: 'missing', label: 'Faltam', count: total.missing },
          { value: 'dups', label: 'Repetidos', count: total.dups },
        ]}
      />

      {/* O fundo fica fora da máscara do esbatido, para o conteúdo não se ver por trás das fichas. */}
      <div className="sticky top-14 z-[9] -mx-4 mt-2.5 bg-bg sm:-mx-6">
        <div
          ref={chipsRef}
          onPointerDown={(e) => delete e.currentTarget.dataset.slide}
          className="flex gap-2 overflow-x-auto py-1.5 pr-8 pl-4 [mask-image:linear-gradient(90deg,#000_calc(100%-32px),transparent)] [scrollbar-width:none] sm:pl-6"
        >
          {groups.map((g) => {
            if (g.kind === 'type' && g.stickers.length === 0) return null
            const p = progress(g.stickers, counts)
            const on = current === g.key
            return (
              <button
                key={g.key}
                type="button"
                data-sec={g.key}
                aria-current={on ? 'location' : undefined}
                onClick={() => jumpTo(g.key)}
                style={g.kind === 'type' ? typeStyle(g.type) : undefined}
                className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] font-semibold whitespace-nowrap transition-colors ${g.kind === 'type' ? 'cfc-type' : ''} ${on ? 'border-pri bg-pri/12 text-tx ring-1 ring-pri' : 'border-tx/12 bg-s1 text-tx2'}`}
              >
                {g.kind === 'type' ? (
                  <>
                    <TypeIcon
                      icon={g.type.icon}
                      size={15}
                      strokeWidth={2.4}
                      className="text-[var(--type-ink)]"
                    />
                    <b className="font-d text-[15px] tracking-[.03em] text-tx">{g.name}</b>
                  </>
                ) : (
                  <>
                    {album?.logos?.[g.key] ? (
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-plate ring-1 ring-line">
                        <img
                          src={album.logos[g.key]}
                          alt=""
                          className="size-[21px] object-contain"
                        />
                      </span>
                    ) : (
                      <SectionDot
                        color={g.section.color}
                        color2={g.section.color2}
                        pattern={g.section.pattern}
                      />
                    )}
                    <b className="font-d text-[15px] tracking-[.03em] text-tx">{g.key}</b>
                  </>
                )}
                {p.have}/{p.total}
              </button>
            )
          })}
        </div>
      </div>

      {visible.length === 0 && (
        <div className="mt-6">
          <EmptyState
            icon={<SearchX size={26} />}
            title={
              query
                ? 'Sem resultados'
                : filter === 'dups'
                  ? 'Sem repetidos'
                  : filter === 'missing'
                    ? 'Nada em falta'
                    : 'Sem especiais'
            }
          >
            {query
              ? `Nenhum cromo corresponde a "${query}".`
              : filter === 'dups'
                ? `Ainda não tens ${onlySpecials ? 'especiais ' : ''}repetidos.`
                : filter === 'missing'
                  ? onlySpecials
                    ? 'Já tens todos os especiais!'
                    : 'Tens a caderneta completa!'
                  : 'Esta caderneta não tem cromos especiais.'}
          </EmptyState>
        </div>
      )}

      {visible.map((g) => {
        const own = g.kind === 'type'
        return (
          <div
            key={g.key}
            id={`sec-${g.key}`}
            style={own ? typeStyle(g.type) : undefined}
            className={`scroll-mt-28 ${own ? 'cfc-type' : ''}`}
          >
            <div className="mt-5 mb-2 flex items-end justify-between gap-3">
              {own ? (
                <span className="grid size-11 shrink-0 place-items-center self-center rounded-[12px] border-[1.5px] border-[var(--type-ink)] bg-[color-mix(in_srgb,var(--type-ink)_14%,transparent)] text-[var(--type-ink)]">
                  <TypeIcon icon={g.type.icon} size={22} strokeWidth={2.2} />
                </span>
              ) : (
                album?.logos?.[g.key] && (
                  <ClubBadge
                    label={g.key}
                    image={album.logos[g.key]}
                    color={g.section.color}
                    color2={g.section.color2}
                    pattern={g.section.pattern}
                    className="size-11 self-center"
                  />
                )
              )}
              <div className="min-w-0 flex-1">
                <h2
                  className={`truncate font-d text-[26px] leading-none font-bold uppercase ${own ? 'text-[var(--type-ink)]' : ''}`}
                >
                  {g.name}
                </h2>
                <p className="text-[12px] text-tx2">
                  {g.stickers.length === 0 ? (
                    'ainda sem cromos'
                  ) : (
                    <>
                      {rangeLabel(g.stickers)}
                      {g.progress.dups > 0 && (
                        <>
                          {' · '}
                          <span className="text-cyan">
                            {g.progress.dups} repetido{g.progress.dups > 1 ? 's' : ''}
                          </span>
                        </>
                      )}
                      {' · '}
                      {g.progress.missing === 0 ? 'completa' : `${g.progress.missing} em falta`}
                    </>
                  )}
                </p>
              </div>
              {g.stickers.length > 0 && (
                <span
                  className={`flex items-center gap-1 font-d text-[30px] leading-none font-bold ${own ? 'text-[var(--type-ink)]' : 'text-pri'}`}
                >
                  {g.progress.pct === 100 && (
                    <CircleCheck size={22} strokeWidth={2.4} aria-hidden />
                  )}
                  {g.progress.pct}%
                </span>
              )}
            </div>
            {g.stickers.length > 0 && (
              <>
                <Bar pct={g.progress.pct} tone={own ? 'type' : 'pri'} />
                <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-12">
                  {g.shown.map((s) => (
                    <Tile
                      key={s.n}
                      sticker={s}
                      type={types.get(s.type)}
                      club={own ? clubs.get(s.section) : undefined}
                      logo={emblemLogo(album, s)}
                      count={counts[s.n] ?? 0}
                      onClick={() => open(s)}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )
      })}

      {visible.length > 0 && <Legend types={album.types.filter((t) => t.place === 'club')} />}

      <StickerSheet
        album={album}
        list={sheet?.list ?? []}
        index={sheet?.index ?? null}
        counts={counts}
        onIndex={(index) => setSheet((s) => (s ? { ...s, index } : s))}
        onClose={() => setSheet(null)}
        onCount={setCount}
      />
    </section>
  )
}

function Legend({ types }: { types: StickerType[] }) {
  return (
    <div className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-[12px] text-tx2">
      <span className="flex items-center gap-1.5">
        <i className="cfc-have h-3.5 w-3 rounded-[3px]" />
        Tenho
      </span>
      <span className="flex items-center gap-1.5">
        <i className="h-3.5 w-3 rounded-[3px] border-[1.5px] border-dashed border-miss" />
        Falta
      </span>
      <span className="flex items-center gap-1.5">
        <i className="h-3 w-[18px] rounded-full bg-cyan" />
        Repetidos
      </span>
      {types.filter(typeMarked).map((t) => (
        <span
          key={t.id}
          style={typeStyle(t)}
          className="cfc-type flex items-center gap-1.5 text-[var(--type-ink)]"
        >
          <TypeIcon icon={t.icon} size={13} strokeWidth={2.4} />
          {t.name}
        </span>
      ))}
    </div>
  )
}

function Skeleton() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="A carregar a caderneta">
      <div className="h-7 w-48 rounded bg-s1" />
      <div className="mt-3 h-11 rounded bg-s1" />
      <div className="mt-6 grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-12">
        {Array.from({ length: 20 }, (_, i) => (
          <div key={i} className="aspect-[5/6] rounded-[10px] bg-s1" />
        ))}
      </div>
    </div>
  )
}
