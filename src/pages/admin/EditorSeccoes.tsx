import { ArrowDown, ArrowUp, Hash, Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../components/Button'
import { ColorSheet } from '../../components/ColorSheet'
import { ImageSheet } from '../../components/ImageSheet'
import { Sheet } from '../../components/Sheet'
import { Banner, ClubBadge, Field } from '../../components/ui'
import {
  SECTION_COLORS,
  stickersFromRanges,
  type AlbumData,
  type Section,
  type SectionPattern,
} from '../../lib/album'
import { LOGO_SPEC } from '../../lib/image'
import type { Update } from './EditorCaderneta'

interface Editing {
  index: number | null // null = nova secção
  id: string
  name: string
  color: string
  color2?: string
  pattern?: SectionPattern
  logo: string | null
  from: string
  to: string
  generate: boolean // criar já os cromos do intervalo ao guardar
}

export function EditorSeccoes({ album, update }: { album: AlbumData; update: Update }) {
  const [editing, setEditing] = useState<Editing | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [confirmGenerate, setConfirmGenerate] = useState(false)
  const [colorOpen, setColorOpen] = useState(false)
  const [logoOpen, setLogoOpen] = useState(false)
  const pendingStickers = stickersFromRanges(album)
  const toGenerate = pendingStickers.length
  // Resumo por secção do que "Criar em falta" vai criar (ex.: SCB 100–121: 22 novos).
  const generateBySection = album.sections
    .map((s) => ({ s, n: pendingStickers.filter((x) => x.section === s.id).length }))
    .filter((x) => x.n > 0)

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
      logo: null,
      from: last ? String(last[1] + 1) : '',
      to: '',
      generate: true,
    })
  }

  function openEdit(i: number) {
    const s = album.sections[i]
    setEditing({
      index: i,
      id: s.id,
      name: s.name,
      color: s.color,
      color2: s.color2,
      pattern: s.pattern,
      logo: album.logos?.[s.id] ?? null,
      from: s.range ? String(s.range[0]) : '',
      to: s.range ? String(s.range[1]) : '',
      generate: true,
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

  // Quantos cromos do intervalo desta secção ainda não existem (para a opção "criar já").
  const existingNums = new Set(album.stickers.map((s) => s.n))
  let rangeMissing = 0
  if (!error && from !== null && to !== null)
    for (let i = from; i <= to; i++) if (!existingNums.has(String(i))) rangeMissing++

  function saveSection() {
    if (!e || error) return
    const section: Section = {
      id,
      name: e.name.trim(),
      color: e.color,
      // Só grava a segunda cor quando existe (o Firestore não aceita campos undefined).
      ...(e.color2 ? { color2: e.color2, pattern: e.pattern ?? 'v' } : {}),
      range: from !== null && to !== null ? [from, to] : null,
    }
    const withGenerated = (a: AlbumData): AlbumData =>
      e.generate && section.range
        ? {
            ...a,
            stickers: [
              ...a.stickers,
              ...stickersFromRanges(a).filter((x) => x.section === section.id),
            ],
          }
        : a
    const oldKey = e.index === null ? null : album.sections[e.index].id
    const withLogo = (a: AlbumData): AlbumData => {
      const logos = { ...a.logos }
      if (oldKey) delete logos[oldKey]
      if (e.logo) logos[section.id] = e.logo
      return { ...a, logos }
    }
    update((a0) => {
      const a = withLogo(a0)
      if (e.index === null) return withGenerated({ ...a, sections: [...a.sections, section] })
      const oldId = a.sections[e.index].id
      return withGenerated({
        ...a,
        sections: a.sections.map((s, i) => (i === e.index ? section : s)),
        // Mudar a sigla atualiza os cromos dessa secção.
        stickers:
          oldId === id
            ? a.stickers
            : a.stickers.map((s) => (s.section === oldId ? { ...s, section: id } : s)),
      })
    })
    setEditing(null)
  }

  function deleteSection() {
    if (!e || e.index === null) return
    const oldId = album.sections[e.index].id
    update(({ logos: { [oldId]: _gone, ...logos } = {}, ...a }) => ({
      ...a,
      logos,
      sections: a.sections.filter((_, i) => i !== e.index),
      stickers: a.stickers.filter((s) => s.section !== oldId),
    }))
    setEditing(null)
  }

  const editingCount =
    e && e.index !== null ? (countBySection.get(album.sections[e.index].id) ?? 0) : 0

  return (
    <div>
      {/* "Criar N em falta" só aparece quando há números de intervalos ainda sem cromo. */}
      <div className="flex gap-2">
        <Button className="h-10 text-[13px]" onClick={openNew}>
          <Plus size={16} /> Secção
        </Button>
        {toGenerate > 0 && (
          <Button
            variant="pri"
            className="h-10 text-[13px] whitespace-nowrap"
            aria-describedby="gerar-ajuda"
            onClick={() => setConfirmGenerate(true)}
          >
            <Hash size={16} /> Criar {toGenerate} em falta
          </Button>
        )}
      </div>
      {toGenerate > 0 && (
        <p id="gerar-ajuda" className="mt-1.5 text-[12px] text-tx3">
          {toGenerate === 1
            ? '1 número dos intervalos ainda sem cromo.'
            : `${toGenerate} números dos intervalos ainda sem cromo.`}
        </p>
      )}

      {album.sections.length === 0 ? (
        <p className="mt-6 text-center text-tx2">
          Ainda não há secções. Cria uma por clube (ex.: SCB · SC Braga · 100–121).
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
                    color2={s.color2}
                    pattern={s.pattern}
                    image={album.logos?.[s.id]}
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
      <ol className="mt-3 flex list-decimal flex-col gap-1 pl-5 text-[12px] text-tx3">
        <li>
          Cria uma secção por clube com o intervalo de números (ex.: 100 a 121). Ao guardar, os
          cromos desse intervalo são criados logo.
        </li>
        <li>
          Se faltarem números num intervalo (por exemplo, se o alargaste depois), aparece o botão
          “Criar em falta” para os criar de uma vez.
        </li>
        <li>Preenche os nomes no separador Cromos (ou importa um CSV).</li>
      </ol>

      <Sheet
        open={confirmGenerate}
        onClose={() => setConfirmGenerate(false)}
        title={`Criar ${toGenerate} cromo${toGenerate === 1 ? '' : 's'} em falta`}
      >
        <p className="text-[13px] text-tx2">
          Os cromos ficam sem nome, para preencheres depois. Os números que já existem não mudam.
        </p>
        <ul className="mt-3 rounded-lg border border-line bg-s1">
          {generateBySection.map(({ s: sec, n }) => (
            <li
              key={sec.id}
              className="flex min-h-12 items-center gap-3 border-t border-line px-3 first:border-t-0"
            >
              <ClubBadge
                label={sec.id}
                color={sec.color}
                color2={sec.color2}
                pattern={sec.pattern}
                image={album.logos?.[sec.id]}
                className="h-8 min-w-8 px-1 text-[11px]"
              />
              <span className="min-w-0 flex-1 truncate font-semibold">{sec.name}</span>
              <span className="shrink-0 text-[12px] text-tx2">
                {sec.range ? `${sec.range[0]}–${sec.range[1]} · ` : ''}
                {n} novo{n === 1 ? '' : 's'}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex gap-2">
          <Button onClick={() => setConfirmGenerate(false)}>Cancelar</Button>
          <Button
            variant="pri"
            onClick={() => {
              update((a) => ({ ...a, stickers: [...a.stickers, ...stickersFromRanges(a)] }))
              setConfirmGenerate(false)
            }}
          >
            Criar
          </Button>
        </div>
      </Sheet>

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
                placeholder="SCB"
                autoCapitalize="characters"
                onChange={(ev) => setEditing({ ...e, id: ev.target.value.toUpperCase() })}
              />
              <Field
                label="Nome"
                className="flex-1"
                value={e.name}
                maxLength={40}
                placeholder="SC Braga"
                onChange={(ev) => setEditing({ ...e, name: ev.target.value })}
              />
            </div>
            <div>
              <span className="text-[11px] font-bold tracking-wider text-tx3 uppercase">Cor</span>
              <button
                type="button"
                onClick={() => setColorOpen(true)}
                className="mt-1.5 flex h-14 w-full items-center gap-3 rounded border border-line bg-s1 px-3 text-left focus:border-pri"
              >
                <ClubBadge
                  label={id || 'ABC'}
                  color={e.color}
                  color2={e.color2}
                  pattern={e.pattern}
                  className="h-9 min-w-11 px-1 text-[12px]"
                />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">
                    {e.color2
                      ? `Duas cores · ${e.pattern === 'h' ? 'horizontal' : 'vertical'}`
                      : 'Uma cor'}
                  </span>
                  <span className="block text-[12px] text-tx2 uppercase">
                    {e.color2 ? `${e.color} · ${e.color2}` : e.color}
                  </span>
                </span>
                <span className="text-[13px] font-bold text-pri">Mudar</span>
              </button>
              {colorOpen && (
                <ColorSheet
                  label={id}
                  value={{ color: e.color, color2: e.color2, pattern: e.pattern }}
                  onApply={(v) => setEditing({ ...e, ...v })}
                  onClose={() => setColorOpen(false)}
                />
              )}
            </div>
            <div>
              <span className="text-[11px] font-bold tracking-wider text-tx3 uppercase">
                Logo (opcional)
              </span>
              <button
                type="button"
                onClick={() => setLogoOpen(true)}
                className="mt-1.5 flex h-14 w-full items-center gap-3 rounded border border-line bg-s1 px-3 text-left focus:border-pri"
              >
                <ClubBadge
                  label={id || 'ABC'}
                  color={e.color}
                  color2={e.color2}
                  pattern={e.pattern}
                  image={e.logo}
                  className="h-9 min-w-11 px-1 text-[12px]"
                />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{e.logo ? 'Com logo' : 'Sem logo'}</span>
                  <span className="block text-[12px] text-tx2">
                    {e.logo ? 'Por cima da cor da secção' : 'Mostra a sigla sobre a cor'}
                  </span>
                </span>
                <span className="text-[13px] font-bold text-pri">
                  {e.logo ? 'Mudar' : 'Escolher'}
                </span>
              </button>
              {logoOpen && (
                <ImageSheet
                  title="Logo do clube"
                  spec={LOGO_SPEC}
                  value={e.logo}
                  preview={(img) => (
                    <ClubBadge
                      label={id || 'ABC'}
                      color={e.color}
                      color2={e.color2}
                      pattern={e.pattern}
                      image={img}
                      className="size-16 shrink-0 text-[18px]"
                    />
                  )}
                  hint="Ideal: PNG de 512×512 px com fundo transparente e 8% de margem. A app reduz para 128 px (até 12 KB)."
                  onApply={(img) => setEditing({ ...e, logo: img })}
                  onClose={() => setLogoOpen(false)}
                />
              )}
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
              O intervalo é opcional: são os números desta secção na caderneta (ex.: 100 a 121).
            </p>
            {rangeMissing > 0 && (
              <label className="flex items-start gap-3 rounded border border-line bg-s1 p-3">
                <input
                  type="checkbox"
                  checked={e.generate}
                  onChange={(ev) => setEditing({ ...e, generate: ev.target.checked })}
                  className="mt-0.5 size-5 shrink-0 accent-[var(--color-pri)]"
                />
                <span className="text-[13px]">
                  <span className="block font-semibold">
                    Criar já os {rangeMissing} cromo{rangeMissing === 1 ? '' : 's'} ({from}–{to})
                  </span>
                  <span className="block text-tx2">
                    Ficam sem nome, para preencheres depois no separador Cromos.
                  </span>
                </span>
              </label>
            )}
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
