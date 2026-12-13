import { ArrowDown, ArrowUp, Hash, Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../components/Button'
import { Sheet } from '../../components/Sheet'
import { Banner, ClubBadge, Field } from '../../components/ui'
import { SECTION_COLORS, stickersFromRanges, type AlbumData, type Section } from '../../lib/album'
import type { Update } from './EditorCaderneta'

interface Editing {
  index: number | null // null = nova secção
  id: string
  name: string
  color: string
  from: string
  to: string
}

export function EditorSeccoes({ album, update }: { album: AlbumData; update: Update }) {
  const [editing, setEditing] = useState<Editing | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const toGenerate = stickersFromRanges(album).length

  const countBySection = new Map<string, number>()
  for (const s of album.stickers)
    countBySection.set(s.section, (countBySection.get(s.section) ?? 0) + 1)

  function openNew() {
    const last = album.sections.at(-1)?.range
    setEditing({
      index: null,
      id: '',
      name: '',
      color: SECTION_COLORS[album.sections.length % SECTION_COLORS.length],
      from: last ? String(last[1] + 1) : '',
      to: '',
    })
  }

  function openEdit(i: number) {
    const s = album.sections[i]
    setEditing({
      index: i,
      id: s.id,
      name: s.name,
      color: s.color,
      from: s.range ? String(s.range[0]) : '',
      to: s.range ? String(s.range[1]) : '',
    })
    setConfirmDelete(false)
  }

  function move(i: number, dir: -1 | 1) {
    update((a) => {
      const sections = [...a.sections]
      const j = i + dir
      if (j < 0 || j >= sections.length) return a
      ;[sections[i], sections[j]] = [sections[j], sections[i]]
      return { ...a, sections }
    })
  }

  const e = editing
  const id = e?.id.trim().toUpperCase() ?? ''
  const from = e && e.from !== '' ? Number(e.from) : null
  const to = e && e.to !== '' ? Number(e.to) : null
  let error: string | null = null
  if (e) {
    if (!id) error = 'A sigla é obrigatória'
    else if (!/^[A-Z0-9]{1,6}$/.test(id)) error = 'A sigla só pode ter letras e números (até 6)'
    else if (album.sections.some((s, i) => s.id === id && i !== e.index))
      error = `Já existe uma secção ${id}`
    else if (!e.name.trim()) error = 'O nome é obrigatório'
    else if ((from === null) !== (to === null)) error = 'Preenche os dois números do intervalo'
    else if (
      from !== null &&
      to !== null &&
      (!Number.isInteger(from) || !Number.isInteger(to) || from > to)
    )
      error = 'Intervalo inválido'
  }

  function saveSection() {
    if (!e || error) return
    const section: Section = {
      id,
      name: e.name.trim(),
      color: e.color,
      range: from !== null && to !== null ? [from, to] : null,
    }
    update((a) => {
      if (e.index === null) return { ...a, sections: [...a.sections, section] }
      const oldId = a.sections[e.index].id
      return {
        ...a,
        sections: a.sections.map((s, i) => (i === e.index ? section : s)),
        // Mudar a sigla atualiza os cromos dessa secção.
        stickers:
          oldId === id
            ? a.stickers
            : a.stickers.map((s) => (s.section === oldId ? { ...s, section: id } : s)),
      }
    })
    setEditing(null)
  }

  function deleteSection() {
    if (!e || e.index === null) return
    const oldId = album.sections[e.index].id
    update((a) => ({
      ...a,
      sections: a.sections.filter((_, i) => i !== e.index),
      stickers: a.stickers.filter((s) => s.section !== oldId),
    }))
    setEditing(null)
  }

  const editingCount =
    e && e.index !== null ? (countBySection.get(album.sections[e.index].id) ?? 0) : 0

  return (
    <div>
      <div className="flex gap-2">
        <Button className="h-10 text-[13px]" onClick={openNew}>
          <Plus size={16} /> Secção
        </Button>
        <Button
          className="h-10 text-[13px] whitespace-nowrap"
          disabled={toGenerate === 0}
          onClick={() =>
            update((a) => ({ ...a, stickers: [...a.stickers, ...stickersFromRanges(a)] }))
          }
        >
          <Hash size={16} /> {toGenerate ? `Criar ${toGenerate} números` : 'Criar números'}
        </Button>
      </div>

      {album.sections.length === 0 ? (
        <p className="mt-6 text-center text-tx2">
          Ainda não há secções. Cria uma por clube (ex.: SLB · SL Benfica · 100–121).
        </p>
      ) : (
        <div className="mt-3 rounded-lg border border-line bg-s1">
          {album.sections.map((s, i) => {
            const n = countBySection.get(s.id) ?? 0
            return (
              <div
                key={s.id}
                className="flex min-h-14 items-center gap-2 border-t border-line px-3 py-2 first:border-t-0"
              >
                <button
                  type="button"
                  onClick={() => openEdit(i)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <ClubBadge
                    label={s.id}
                    color={s.color}
                    className="h-9 min-w-9 px-1 text-[12px]"
                  />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{s.name}</span>
                    <span className={`block text-[12px] ${n ? 'text-tx2' : 'text-amber'}`}>
                      {s.range ? `${s.range[0]}–${s.range[1]} · ` : ''}
                      {n} cromo{n === 1 ? '' : 's'}
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={`Subir ${s.id}`}
                  disabled={i === 0}
                  onClick={() => move(i, -1)}
                  className="grid size-9 place-items-center rounded-full text-tx2 disabled:opacity-30"
                >
                  <ArrowUp size={18} />
                </button>
                <button
                  type="button"
                  aria-label={`Descer ${s.id}`}
                  disabled={i === album.sections.length - 1}
                  onClick={() => move(i, 1)}
                  className="grid size-9 place-items-center rounded-full text-tx2 disabled:opacity-30"
                >
                  <ArrowDown size={18} />
                </button>
              </div>
            )
          })}
        </div>
      )}
      <p className="mt-2 text-[12px] text-tx3">
        Toca numa secção para editar sigla, nome, cor e intervalo. “Criar números” acrescenta os
        cromos que faltam nos intervalos, sem nome, para preencheres depois.
      </p>

      <Sheet
        open={!!e}
        onClose={() => setEditing(null)}
        title={e?.index === null ? 'Nova secção' : `Editar ${e?.id ?? ''}`}
      >
        {e && (
          <div className="flex flex-col gap-3">
            <div className="flex gap-3">
              <Field
                label="Sigla"
                className="w-28"
                value={e.id}
                maxLength={6}
                placeholder="SLB"
                autoCapitalize="characters"
                onChange={(ev) => setEditing({ ...e, id: ev.target.value.toUpperCase() })}
              />
              <Field
                label="Nome"
                className="flex-1"
                value={e.name}
                maxLength={40}
                placeholder="SL Benfica"
                onChange={(ev) => setEditing({ ...e, name: ev.target.value })}
              />
            </div>
            <div>
              <span className="text-[11px] font-bold tracking-wider text-tx3 uppercase">Cor</span>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                {SECTION_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Cor ${c}`}
                    onClick={() => setEditing({ ...e, color: c })}
                    className={`size-9 rounded-full border-2 ${e.color === c ? 'border-tx' : 'border-transparent'}`}
                    style={{ background: c }}
                  />
                ))}
                <label className="relative grid size-9 place-items-center overflow-hidden rounded-full border border-line bg-s1 text-[11px] text-tx2">
                  +
                  <input
                    type="color"
                    aria-label="Outra cor"
                    value={e.color}
                    onChange={(ev) => setEditing({ ...e, color: ev.target.value })}
                    className="absolute inset-0 opacity-0"
                  />
                </label>
              </div>
            </div>
            <div className="flex gap-3">
              <Field
                label="Do número"
                inputMode="numeric"
                className="flex-1"
                value={e.from}
                placeholder="100"
                onChange={(ev) => setEditing({ ...e, from: ev.target.value.replace(/\D/g, '') })}
              />
              <Field
                label="Ao número"
                inputMode="numeric"
                className="flex-1"
                value={e.to}
                placeholder="121"
                onChange={(ev) => setEditing({ ...e, to: ev.target.value.replace(/\D/g, '') })}
              />
            </div>
            <p className="-mt-1 text-[12px] text-tx3">
              O intervalo é opcional. Serve para criar os números de uma vez.
            </p>
            {error && (e.id || e.name) && <p className="text-[13px] text-red">{error}</p>}
            <Button variant="pri" disabled={!!error} onClick={saveSection}>
              {e.index === null ? 'Adicionar secção' : 'Guardar secção'}
            </Button>
            {e.index !== null &&
              (confirmDelete ? (
                <Banner tone="error">
                  <p>
                    Apagar a secção {album.sections[e.index].id}
                    {editingCount ? ` e os ${editingCount} cromos dela` : ''}?
                  </p>
                  <div className="mt-2 flex gap-2">
                    <Button className="h-10" onClick={() => setConfirmDelete(false)}>
                      Cancelar
                    </Button>
                    <Button className="h-10" variant="danger" onClick={deleteSection}>
                      Apagar
                    </Button>
                  </div>
                </Banner>
              ) : (
                <Button variant="ghost" className="text-red" onClick={() => setConfirmDelete(true)}>
                  Apagar secção
                </Button>
              ))}
          </div>
        )}
      </Sheet>
    </div>
  )
}
