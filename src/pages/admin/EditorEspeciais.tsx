import { Plus, Star } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../components/Button'
import { Sheet } from '../../components/Sheet'
import { Field } from '../../components/ui'
import { slugify, type AlbumData } from '../../lib/album'
import type { Update } from './EditorCaderneta'

/** Categorias de cromos especiais (moldura dourada na caderneta). */
export function EditorEspeciais({ album, update }: { album: AlbumData; update: Update }) {
  const [editing, setEditing] = useState<{ index: number | null; name: string } | null>(null)

  const countByType = new Map<string, number>()
  for (const s of album.stickers)
    if (s.type) countByType.set(s.type, (countByType.get(s.type) ?? 0) + 1)

  const e = editing
  const name = e?.name.trim() ?? ''
  const duplicate = album.categories.some(
    (c, i) => i !== e?.index && c.name.toLowerCase() === name.toLowerCase(),
  )

  function save() {
    if (!e || !name || duplicate) return
    update((a) => {
      if (e.index !== null)
        return {
          ...a,
          categories: a.categories.map((c, i) => (i === e.index ? { ...c, name } : c)),
        }
      let id = slugify(name) || 'especial'
      while (a.categories.some((c) => c.id === id)) id += '-2'
      return { ...a, categories: [...a.categories, { id, name }] }
    })
    setEditing(null)
  }

  function remove() {
    if (!e || e.index === null) return
    const id = album.categories[e.index].id
    update((a) => ({
      ...a,
      categories: a.categories.filter((_, i) => i !== e.index),
      stickers: a.stickers.map((s) => (s.type === id ? { ...s, type: '' } : s)),
    }))
    setEditing(null)
  }

  return (
    <div>
      <Button className="h-10 text-[13px]" onClick={() => setEditing({ index: null, name: '' })}>
        <Plus size={16} /> Tipo de especial
      </Button>
      {album.categories.length === 0 ? (
        <p className="mt-6 text-center text-tx2">
          Sem tipos de especiais. Todos os cromos são normais.
        </p>
      ) : (
        <div className="mt-3 rounded-lg border border-line bg-s1">
          {album.categories.map((c, i) => {
            const n = countByType.get(c.id) ?? 0
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setEditing({ index: i, name: c.name })}
                className="flex min-h-14 w-full items-center gap-3 border-t border-line px-3 text-left first:border-t-0"
              >
                <span className="grid size-9 place-items-center rounded-[10px] border-[1.5px] border-gold bg-gold/10 text-gold">
                  <Star size={16} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{c.name}</span>
                  <span className="block text-[12px] text-tx2">
                    {n} cromo{n === 1 ? '' : 's'}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      )}
      <p className="mt-2 text-[12px] text-tx3">
        Os especiais (estrelas, emblemas, cromos brilhantes…) aparecem com moldura dourada. Escolhe
        o tipo de cada cromo no separador Cromos ou na coluna “tipo” do CSV.
      </p>

      <Sheet
        open={!!e}
        onClose={() => setEditing(null)}
        title={e?.index === null ? 'Novo tipo de especial' : 'Editar especial'}
      >
        {e && (
          <div className="flex flex-col gap-3">
            <Field
              label="Nome"
              value={e.name}
              maxLength={40}
              placeholder="Estrelas"
              autoFocus
              onChange={(ev) => setEditing({ ...e, name: ev.target.value })}
            />
            {duplicate && <p className="text-[13px] text-red">Já existe um tipo com este nome.</p>}
            <Button variant="pri" disabled={!name || duplicate} onClick={save}>
              Guardar
            </Button>
            {e.index !== null && (
              <Button variant="ghost" className="text-red" onClick={remove}>
                Apagar (os cromos deste tipo passam a normais)
              </Button>
            )}
          </div>
        )}
      </Sheet>
    </div>
  )
}
