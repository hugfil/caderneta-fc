import { Plus, Search, Star, Upload } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Button } from '../../components/Button'
import { Sheet } from '../../components/Sheet'
import { Banner, ClubBadge, Field } from '../../components/ui'
import { cmpN, norm, type AlbumData, type Sticker } from '../../lib/album'
import type { Update } from './EditorCaderneta'
import { ImportarCsv } from './ImportarCsv'

const LIMIT = 200

interface Editing {
  original: string | null // número original (null = novo)
  s: Sticker
}

export function EditorCromos({ album, update }: { album: AlbumData; update: Update }) {
  const [query, setQuery] = useState('')
  const [section, setSection] = useState('')
  const [editing, setEditing] = useState<Editing | null>(null)
  const [importing, setImporting] = useState(false)
  const [showAll, setShowAll] = useState(false)

  const sectionById = useMemo(() => new Map(album.sections.map((s) => [s.id, s])), [album.sections])
  const sectionOrder = useMemo(
    () => new Map(album.sections.map((s, i) => [s.id, i])),
    [album.sections],
  )

  const list = useMemo(() => {
    const q = norm(query)
    return album.stickers
      .filter(
        (s) =>
          (!section || s.section === section) &&
          (!q || norm(s.n).startsWith(q) || norm(s.name).includes(q)),
      )
      .sort(
        (a, b) =>
          (sectionOrder.get(a.section) ?? 999) - (sectionOrder.get(b.section) ?? 999) ||
          cmpN(a.n, b.n),
      )
  }, [album.stickers, query, section, sectionOrder])

  function openNew() {
    const nums = album.stickers.map((s) => Number(s.n)).filter(Number.isInteger)
    const next = nums.length ? String(Math.max(...nums) + 1) : '1'
    setEditing({
      original: null,
      s: {
        n: next,
        name: '',
        pos: '',
        section: section || album.sections.at(-1)?.id || '',
        type: '',
        rarity: 0,
      },
    })
  }

  const e = editing
  let error: string | null = null
  if (e) {
    const n = e.s.n.trim()
    if (!n) error = 'O número é obrigatório'
    else if (n !== e.original && album.stickers.some((s) => s.n === n))
      error = `Já existe o cromo ${n}`
    else if (!e.s.section) error = 'Escolhe a secção'
  }

  function saveSticker(addAnother: boolean) {
    if (!e || error) return
    const s: Sticker = {
      ...e.s,
      n: e.s.n.trim(),
      name: e.s.name.trim(),
      pos: e.s.pos.trim().toUpperCase(),
    }
    update((a) => ({
      ...a,
      stickers:
        e.original === null
          ? [...a.stickers, s]
          : a.stickers.map((x) => (x.n === e.original ? s : x)),
    }))
    if (addAnother) {
      const asNum = Number(s.n)
      setEditing({
        original: null,
        s: {
          ...s,
          n: Number.isInteger(asNum) ? String(asNum + 1) : '',
          name: '',
          pos: '',
          rarity: 0,
        },
      })
    } else setEditing(null)
  }

  function deleteSticker() {
    if (!e || e.original === null) return
    update((a) => ({ ...a, stickers: a.stickers.filter((x) => x.n !== e.original) }))
    setEditing(null)
  }

  if (importing)
    return <ImportarCsv album={album} update={update} onClose={() => setImporting(false)} />

  const shown = showAll ? list : list.slice(0, LIMIT)
  const set = (patch: Partial<Sticker>) => e && setEditing({ ...e, s: { ...e.s, ...patch } })

  return (
    <div>
      <div className="flex gap-2">
        <Button className="h-10 text-[13px]" onClick={() => setImporting(true)}>
          <Upload size={16} /> Importar CSV
        </Button>
        <Button
          className="h-10 text-[13px]"
          disabled={album.sections.length === 0}
          onClick={openNew}
        >
          <Plus size={16} /> Cromo
        </Button>
      </div>
      {album.sections.length === 0 && (
        <p className="mt-2 text-[12px] text-amber">
          Cria primeiro as secções (ou importa um CSV, que as cria).
        </p>
      )}

      <div className="mt-3 flex gap-2">
        <div className="flex h-10 flex-1 items-center gap-2 rounded border border-line bg-s1 px-3">
          <Search size={16} className="text-tx3" />
          <input
            value={query}
            onChange={(ev) => setQuery(ev.target.value)}
            placeholder="Procurar número ou nome"
            aria-label="Procurar cromos"
            className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-tx3"
          />
        </div>
        <select
          value={section}
          onChange={(ev) => setSection(ev.target.value)}
          aria-label="Filtrar por secção"
          className="h-10 rounded border border-line bg-s1 px-2 text-tx"
        >
          <option value="">Todas</option>
          {album.sections.map((s) => (
            <option key={s.id} value={s.id}>
              {s.id}
            </option>
          ))}
        </select>
      </div>

      <p className="mt-3 mb-1.5 text-[12px] text-tx3">
        {list.length} de {album.stickers.length} cromos
      </p>
      {list.length > 0 && (
        <div className="rounded-lg border border-line bg-s1">
          {shown.map((s) => {
            const sec = sectionById.get(s.section)
            return (
              <button
                key={s.n}
                type="button"
                onClick={() => setEditing({ original: s.n, s })}
                className="flex min-h-12 w-full items-center gap-3 border-t border-line px-3 py-1.5 text-left first:border-t-0"
              >
                <span
                  className={`w-12 shrink-0 font-d text-[20px] font-bold ${s.type ? 'text-gold' : ''}`}
                >
                  {s.n}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block truncate ${s.name ? 'font-semibold' : 'text-amber'}`}>
                    {s.name || 'Sem nome'}
                  </span>
                  {s.pos && <span className="block text-[11px] text-tx3">{s.pos}</span>}
                </span>
                {s.type && <Star size={14} className="shrink-0 text-gold" />}
                <ClubBadge
                  label={s.section || '?'}
                  color={sec?.color}
                  className={`h-6 min-w-9 px-1 text-[11px] ${sec ? '' : 'border-red text-red'}`}
                />
              </button>
            )
          })}
        </div>
      )}
      {!showAll && list.length > LIMIT && (
        <Button variant="ghost" onClick={() => setShowAll(true)}>
          Mostrar mais {list.length - LIMIT}
        </Button>
      )}

      <Sheet
        open={!!e}
        onClose={() => setEditing(null)}
        title={e?.original === null ? 'Novo cromo' : `Cromo ${e?.original ?? ''}`}
      >
        {e && (
          <div className="flex flex-col gap-3">
            <div className="flex gap-3">
              <Field
                label="Número"
                className="w-28"
                value={e.s.n}
                maxLength={8}
                onChange={(ev) => set({ n: ev.target.value })}
              />
              <Field
                label="Nome"
                className="flex-1"
                value={e.s.name}
                maxLength={60}
                autoFocus={e.original === null}
                onChange={(ev) => set({ name: ev.target.value })}
              />
            </div>
            <div className="flex gap-3">
              <Field
                label="Posição"
                className="w-28"
                value={e.s.pos}
                maxLength={4}
                placeholder="DC"
                onChange={(ev) => set({ pos: ev.target.value.toUpperCase() })}
              />
              <Select label="Secção" value={e.s.section} onChange={(v) => set({ section: v })}>
                {!sectionById.has(e.s.section) && (
                  <option value={e.s.section}>{e.s.section || '—'}</option>
                )}
                {album.sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id} · {s.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex gap-3">
              <Select label="Tipo" value={e.s.type} onChange={(v) => set({ type: v })}>
                <option value="">Normal</option>
                {album.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    Especial · {c.name}
                  </option>
                ))}
              </Select>
              <Select
                label="Raridade"
                value={String(e.s.rarity)}
                onChange={(v) => set({ rarity: Number(v) })}
              >
                <option value="0">Normal</option>
                <option value="1">Raro</option>
                <option value="2">Muito raro</option>
              </Select>
            </div>
            {error && <p className="text-[13px] text-red">{error}</p>}
            <div className="flex gap-2">
              {e.original === null && (
                <Button disabled={!!error} onClick={() => saveSticker(true)}>
                  Guardar e outro
                </Button>
              )}
              <Button variant="pri" disabled={!!error} onClick={() => saveSticker(false)}>
                Guardar
              </Button>
            </div>
            {e.original !== null && (
              <Button variant="ghost" className="text-red" onClick={deleteSticker}>
                Apagar cromo
              </Button>
            )}
            {e.original !== null && album.status !== 'draft' && (
              <Banner tone="info">
                Mudar o número de um cromo de uma caderneta publicada não muda as coleções de quem
                já o marcou.
              </Banner>
            )}
          </div>
        )}
      </Sheet>
    </div>
  )
}

function Select({
  label,
  value,
  onChange,
  children,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  children: ReactNode
}) {
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1.5">
      <span className="text-[11px] font-bold tracking-wider text-tx3 uppercase">{label}</span>
      <select
        value={value}
        onChange={(ev) => onChange(ev.target.value)}
        className="h-12 min-w-0 rounded border border-line bg-s1 px-2 text-[15px] text-tx outline-none focus:border-pri"
      >
        {children}
      </select>
    </label>
  )
}
