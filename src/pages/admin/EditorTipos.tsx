import { ArrowDown, ArrowUp, Check, Plus } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { Button } from '../../components/Button'
import { Segmented } from '../../components/Segmented'
import { Sheet } from '../../components/Sheet'
import { TypeIcon } from '../../components/TypeIcon'
import { TYPE_COLORS, typeStyle } from '../../lib/typeStyle'
import { Field } from '../../components/ui'
import {
  defaultTypeId,
  norm,
  slugify,
  TYPE_ICONS,
  type AlbumData,
  type StickerType,
  type TypePlace,
} from '../../lib/album'
import type { Update } from './EditorCaderneta'

interface Editing {
  /** Id do tipo (null = novo). */
  id: string | null
  draft: StickerType
}

const PLACE_LABEL: Record<TypePlace, string> = {
  club: 'Na secção do clube',
  own: 'Secção própria',
}

/**
 * Tipos de cromo da caderneta (Emblema, Jogador, Megacraques…). Cada tipo diz onde aparece
 * (na secção do clube ou numa secção própria depois dos clubes), a cor e o ícone com que se
 * destaca, e se conta como especial. A ordem dos tipos é a ordem das secções próprias.
 */
export function EditorTipos({ album, update }: { album: AlbumData; update: Update }) {
  const [editing, setEditing] = useState<Editing | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const countByType = new Map<string, number>()
  for (const s of album.stickers) countByType.set(s.type, (countByType.get(s.type) ?? 0) + 1)
  const fallbackId = defaultTypeId(album)

  const e = editing
  const name = e?.draft.name.trim() ?? ''
  const duplicate = !!e && album.types.some((t) => t.id !== e.id && norm(t.name) === norm(name))
  // Cromos deste tipo sem clube: se o tipo passar a ficar no clube, ficam sem sítio.
  const noClub =
    e?.id && e.draft.place === 'club'
      ? album.stickers.filter((s) => s.type === e.id && !s.section).length
      : 0

  function openNew() {
    setConfirmDelete(false)
    setEditing({
      id: null,
      draft: { id: '', name: '', place: 'own', special: true, color: TYPE_COLORS[0], icon: 'star' },
    })
  }

  function openEdit(t: StickerType) {
    setConfirmDelete(false)
    setEditing({ id: t.id, draft: { ...t } })
  }

  function save() {
    if (!e || !name || duplicate) return
    const draft: StickerType = { ...e.draft, name }
    if (!draft.color) delete draft.color
    update((a) => {
      if (e.id !== null)
        return { ...a, types: a.types.map((t) => (t.id === e.id ? { ...draft, id: t.id } : t)) }
      let id = slugify(name) || 'tipo'
      while (a.types.some((t) => t.id === id)) id += '-2'
      return { ...a, types: [...a.types, { ...draft, id }] }
    })
    setEditing(null)
  }

  function remove() {
    if (!e?.id) return
    const id = e.id
    update((a) => {
      const types = a.types.filter((t) => t.id !== id)
      const to = defaultTypeId({ types })
      return {
        ...a,
        types,
        stickers: a.stickers.map((s) => (s.type === id ? { ...s, type: to } : s)),
      }
    })
    setEditing(null)
  }

  function move(id: string, dir: -1 | 1) {
    update((a) => {
      const types = [...a.types]
      const i = types.findIndex((t) => t.id === id)
      const j = i + dir
      if (i < 0 || j < 0 || j >= types.length) return a
      ;[types[i], types[j]] = [types[j], types[i]]
      return { ...a, types }
    })
  }

  const groups: { place: TypePlace; title: string; list: StickerType[] }[] = [
    {
      place: 'club',
      title: 'Na secção do clube',
      list: album.types.filter((t) => t.place === 'club'),
    },
    {
      place: 'own',
      title: 'Secções próprias (depois dos clubes)',
      list: album.types.filter((t) => t.place === 'own'),
    },
  ]
  const deleting = e?.id ? (countByType.get(e.id) ?? 0) : 0
  const fallbackAfterDelete = e?.id
    ? album.types.find(
        (t) => t.id === defaultTypeId({ types: album.types.filter((x) => x.id !== e.id) }),
      )
    : undefined

  return (
    <div>
      <Button className="h-10 text-[13px]" onClick={openNew}>
        <Plus size={16} /> Tipo de cromo
      </Button>

      {groups.map((g) => (
        <div key={g.place}>
          <h3 className="mt-4 mb-1.5 px-0.5 text-[11px] font-bold tracking-wider text-tx3 uppercase">
            {g.title}
          </h3>
          {g.list.length === 0 ? (
            <p className="rounded-lg border border-dashed border-line px-3 py-3 text-[13px] text-tx3">
              {g.place === 'club'
                ? 'Nenhum tipo fica na secção do clube.'
                : 'Sem secções próprias. Cria um tipo (ex.: Megacraques) e escolhe “Secção própria”.'}
            </p>
          ) : (
            <div className="rounded-lg border border-line bg-s1">
              {g.list.map((t, i) => {
                const n = countByType.get(t.id) ?? 0
                return (
                  <div
                    key={t.id}
                    style={typeStyle(t)}
                    className="cfc-type flex min-h-14 items-center gap-2 border-t border-line px-3 py-2 first:border-t-0"
                  >
                    <button
                      type="button"
                      onClick={() => openEdit(t)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <span className="grid size-9 shrink-0 place-items-center rounded-[10px] border-[1.5px] border-[var(--type-ink)] bg-[color-mix(in_srgb,var(--type-ink)_12%,transparent)] text-[var(--type-ink)]">
                        <TypeIcon icon={t.icon} size={17} />
                      </span>
                      <span className="min-w-0">
                        <span className="flex items-center gap-1.5">
                          <span className="truncate font-semibold">{t.name}</span>
                          {t.special && (
                            <span className="shrink-0 rounded-[6px] bg-gold/14 px-1.5 text-[10px] font-bold text-gold">
                              especial
                            </span>
                          )}
                          {t.id === fallbackId && (
                            <span className="shrink-0 rounded-[6px] bg-s3 px-1.5 text-[10px] font-bold text-tx2">
                              por omissão
                            </span>
                          )}
                        </span>
                        <span className="block text-[12px] text-tx2">
                          {n} cromo{n === 1 ? '' : 's'}
                        </span>
                      </span>
                    </button>
                    {g.place === 'own' && (
                      <>
                        <button
                          type="button"
                          aria-label={`Subir ${t.name}`}
                          disabled={i === 0}
                          onClick={() => move(t.id, -1)}
                          className="grid size-9 place-items-center rounded-full text-tx2 disabled:opacity-30"
                        >
                          <ArrowUp size={18} />
                        </button>
                        <button
                          type="button"
                          aria-label={`Descer ${t.name}`}
                          disabled={i === g.list.length - 1}
                          onClick={() => move(t.id, 1)}
                          className="grid size-9 place-items-center rounded-full text-tx2 disabled:opacity-30"
                        >
                          <ArrowDown size={18} />
                        </button>
                      </>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      ))}
      <p className="mt-3 text-[12px] text-tx3">
        Os cromos novos são do tipo “por omissão”. Escolhe o tipo de cada cromo no separador Cromos
        ou na coluna “tipo” do CSV. As setas mudam a ordem das secções próprias na caderneta.
      </p>

      <Sheet
        open={!!e}
        onClose={() => setEditing(null)}
        title={e?.id === null ? 'Novo tipo de cromo' : 'Editar tipo'}
      >
        {e && (
          <div className="flex flex-col gap-4">
            <Field
              label="Nome"
              value={e.draft.name}
              maxLength={40}
              placeholder="Megacraques"
              autoFocus={e.id === null}
              onChange={(ev) => setEditing({ ...e, draft: { ...e.draft, name: ev.target.value } })}
            />
            {duplicate && (
              <p className="-mt-2 text-[13px] text-red">Já existe um tipo com este nome.</p>
            )}

            <div>
              <span className="text-[11px] font-bold tracking-wider text-tx3 uppercase">
                Onde aparece na caderneta
              </span>
              <Segmented
                className="mt-1.5"
                value={e.draft.place}
                onChange={(place) => setEditing({ ...e, draft: { ...e.draft, place } })}
                options={[
                  { value: 'club', label: PLACE_LABEL.club },
                  { value: 'own', label: PLACE_LABEL.own },
                ]}
              />
              <p className="mt-1.5 text-[12px] text-tx3">
                {e.draft.place === 'own'
                  ? 'Tem a sua secção depois dos clubes. O clube de cada cromo é opcional e dá-lhe uma risca de cor.'
                  : 'Fica junto dos cromos do clube, marcado com a cor e o ícone do tipo.'}
              </p>
              {noClub > 0 && (
                <p className="mt-1.5 text-[12px] text-amber">
                  {noClub} cromo{noClub === 1 ? '' : 's'} deste tipo não{' '}
                  {noClub === 1 ? 'tem' : 'têm'} clube: escolhe-o no separador Cromos.
                </p>
              )}
            </div>

            <div>
              <span className="text-[11px] font-bold tracking-wider text-tx3 uppercase">Cor</span>
              <div className="mt-1.5 flex flex-wrap gap-2">
                <Swatch
                  label="Cor da app"
                  on={!e.draft.color}
                  style={typeStyle({ special: e.draft.special })}
                  onClick={() => setEditing({ ...e, draft: { ...e.draft, color: undefined } })}
                />
                {TYPE_COLORS.map((c) => (
                  <Swatch
                    key={c}
                    label={c}
                    on={e.draft.color === c}
                    style={{ '--type-c': c } as CSSProperties}
                    onClick={() => setEditing({ ...e, draft: { ...e.draft, color: c } })}
                  />
                ))}
              </div>
              <p className="mt-1.5 text-[12px] text-tx3">
                “Cor da app” é verde nos tipos normais e dourado nos especiais.
              </p>
            </div>

            <div style={typeStyle(e.draft)} className="cfc-type">
              <span className="text-[11px] font-bold tracking-wider text-tx3 uppercase">Ícone</span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {TYPE_ICONS.map((icon) => {
                  const on = (e.draft.icon ?? 'star') === icon
                  return (
                    <button
                      key={icon}
                      type="button"
                      aria-pressed={on}
                      aria-label={icon}
                      onClick={() => setEditing({ ...e, draft: { ...e.draft, icon } })}
                      className={`grid size-10 place-items-center rounded-[10px] bg-s2 ${on ? 'text-[var(--type-ink)] ring-2 ring-[var(--type-ink)] ring-inset' : 'text-tx2'}`}
                    >
                      <TypeIcon icon={icon} size={18} />
                    </button>
                  )
                })}
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={e.draft.special}
              onClick={() => setEditing({ ...e, draft: { ...e.draft, special: !e.draft.special } })}
              className="flex w-full items-center gap-3 rounded-lg border border-line bg-s1 px-3.5 py-3 text-left"
            >
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">Conta como especial</span>
                <span className="block text-[12px] text-tx2">
                  Filtro ★ da caderneta, trocas, saquetas e “Séries e especiais”
                </span>
              </span>
              <span
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${e.draft.special ? 'bg-pri' : 'bg-s3'}`}
              >
                <span
                  className={`absolute top-1 size-5 rounded-full bg-white transition-[left] ${e.draft.special ? 'left-6' : 'left-1'}`}
                />
              </span>
            </button>

            <Button variant="pri" disabled={!name || duplicate} onClick={save}>
              Guardar
            </Button>
            {e.id !== null &&
              album.types.length > 1 &&
              (confirmDelete ? (
                <Button variant="danger" onClick={remove}>
                  Apagar mesmo
                  {deleting > 0 && fallbackAfterDelete
                    ? ` (${deleting} cromo${deleting === 1 ? ' passa' : 's passam'} a ${fallbackAfterDelete.name})`
                    : ''}
                </Button>
              ) : (
                <Button variant="ghost" className="text-red" onClick={() => setConfirmDelete(true)}>
                  Apagar tipo
                </Button>
              ))}
          </div>
        )}
      </Sheet>
    </div>
  )
}

function Swatch({
  label,
  on,
  style,
  onClick,
}: {
  label: string
  on: boolean
  style: CSSProperties
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={on}
      onClick={onClick}
      style={style}
      className={`cfc-type grid size-9 place-items-center rounded-full bg-[var(--type-ink)] text-bg ${on ? 'ring-2 ring-tx ring-offset-2 ring-offset-bg' : ''}`}
    >
      {on && <Check size={16} strokeWidth={3} />}
    </button>
  )
}
