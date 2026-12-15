import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  writeBatch,
  updateDoc,
} from 'firebase/firestore'
import {
  Archive,
  ArchiveRestore,
  Copy,
  Library,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '../../components/Button'
import { Segmented } from '../../components/Segmented'
import { Sheet } from '../../components/Sheet'
import { logosRef } from '../../data/logos'
import { Badge, Banner, ClubBadge, EmptyState, Field, TopBar } from '../../components/ui'
import {
  albumBadge,
  finalizeAlbum,
  countSpecials,
  storedAlbum,
  newAlbumId,
  STATUS_LABEL,
  toAlbum,
  validateAlbum,
  type Album,
  type AlbumData,
  type AlbumStatus,
} from '../../lib/album'
import { db } from '../../lib/firebase'
import { reportError } from '../../lib/status'

type Filter = 'all' | AlbumStatus

/** Editor de cadernetas: lista (só admins). */
export function AdminCadernetas() {
  const navigate = useNavigate()
  const [albums, setAlbums] = useState<Album[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<Filter>('all')
  const [menu, setMenu] = useState<Album | null>(null)
  const [dup, setDup] = useState<Album | null>(null)
  const [del, setDel] = useState<Album | null>(null)

  const load = useCallback(() => {
    getDocs(collection(db, 'albums'))
      .then((snap) =>
        setAlbums(
          snap.docs
            .map((d) => toAlbum(d.id, d.data() as AlbumData))
            .sort(
              (a, b) =>
                order(a.status) - order(b.status) || (b.season || '').localeCompare(a.season || ''),
            ),
        ),
      )
      .catch((err) => {
        reportError(err)
        setError('Não foi possível carregar as cadernetas.')
      })
  }, [])

  useEffect(load, [load])

  async function setStatus(a: Album, status: AlbumStatus) {
    setMenu(null)
    try {
      await updateDoc(doc(db, 'albums', a.id), { status, updatedAt: serverTimestamp() })
      load()
    } catch (err) {
      reportError(err)
      setError('Não foi possível alterar a caderneta.')
    }
  }

  async function remove(a: Album) {
    setDel(null)
    try {
      // Primeiro os logos (as regras só deixam um admin apagá-los), depois a caderneta.
      await deleteDoc(logosRef(a.id))
      await deleteDoc(doc(db, 'albums', a.id))
      load()
    } catch (err) {
      reportError(err)
      setError('Não foi possível eliminar a caderneta.')
    }
  }

  const shown = albums?.filter((a) => filter === 'all' || a.status === filter)

  return (
    <main className="mx-auto min-h-dvh max-w-xl px-4 pb-28">
      <TopBar title="Editor de cadernetas" back="/perfil" />
      <Segmented
        className="mt-2"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'Todas' },
          { value: 'published', label: 'Públicas' },
          { value: 'draft', label: 'Rascunhos' },
          { value: 'archived', label: 'Arquivo' },
        ]}
      />

      <div className="mt-4 flex flex-col gap-3">
        {error && <Banner tone="error">{error}</Banner>}
        {!albums &&
          !error &&
          Array.from({ length: 2 }, (_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-lg bg-s1" />
          ))}
        {shown?.length === 0 && (
          <EmptyState icon={<Library size={26} />} title="Nenhuma caderneta">
            Cria a primeira com o botão “Nova caderneta”.
          </EmptyState>
        )}
        {shown?.map((a) => {
          const issues = validateAlbum(a)
          const errors = issues.filter((i) => i.level === 'error').length
          const specials = countSpecials(a)
          return (
            <div
              key={a.id}
              className={`rounded-lg border bg-s1 p-4 ${a.status === 'draft' ? 'border-amber/40' : 'border-line'} ${a.status === 'archived' ? 'opacity-60' : ''}`}
            >
              <div className="flex items-center gap-3">
                <ClubBadge
                  fit
                  label={albumBadge(a)}
                  image={a.icon}
                  accent={a.status === 'published'}
                  className="h-[52px] w-11 text-[15px]"
                />
                <Link to={`/admin/cadernetas/${a.id}`} className="min-w-0 flex-1">
                  <p className="truncate font-bold">{a.name || 'Sem nome'}</p>
                  <p className="text-[12px] text-tx2">
                    {a.stickers.length} cromos{specials ? ` (${specials} especiais)` : ''} ·{' '}
                    {a.sections.length} secções
                  </p>
                </Link>
                <button
                  type="button"
                  aria-label="Mais ações"
                  onClick={() => setMenu(a)}
                  className="grid size-10 place-items-center rounded-full text-tx2"
                >
                  <MoreHorizontal size={22} />
                </button>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <Badge
                  tone={a.status === 'published' ? 'pri' : a.status === 'draft' ? 'amber' : 'mute'}
                >
                  {STATUS_LABEL[a.status]}
                </Badge>
                {a.version > 0 && <Badge>v{a.version}</Badge>}
                {a.status === 'draft' && errors > 0 && (
                  <Badge tone="red">
                    {errors} erro{errors > 1 ? 's' : ''}
                  </Badge>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <div className="fixed right-4 bottom-[max(env(safe-area-inset-bottom),20px)]">
        <Button
          variant="pri"
          className="h-14 w-auto rounded-lg px-5"
          onClick={() => navigate('/admin/cadernetas/nova')}
        >
          <Plus size={22} /> Nova caderneta
        </Button>
      </div>

      <Sheet open={!!menu} onClose={() => setMenu(null)} title={menu?.name || 'Caderneta'}>
        {menu && (
          <div className="flex flex-col rounded-lg bg-s1 p-1">
            <MenuItem
              icon={<Pencil size={18} />}
              onClick={() => navigate(`/admin/cadernetas/${menu.id}`)}
            >
              Editar
            </MenuItem>
            <MenuItem
              icon={<Copy size={18} />}
              onClick={() => {
                setDup(menu)
                setMenu(null)
              }}
            >
              Duplicar como nova época
            </MenuItem>
            {menu.status === 'archived' ? (
              <MenuItem
                icon={<ArchiveRestore size={18} />}
                onClick={() => setStatus(menu, 'published')}
              >
                Repor (publicar outra vez)
              </MenuItem>
            ) : menu.status === 'published' ? (
              <MenuItem icon={<Archive size={18} />} onClick={() => setStatus(menu, 'archived')}>
                Arquivar (quem já a tem continua a vê-la)
              </MenuItem>
            ) : (
              <MenuItem
                icon={<Trash2 size={18} />}
                danger
                onClick={() => {
                  setDel(menu)
                  setMenu(null)
                }}
              >
                Eliminar rascunho
              </MenuItem>
            )}
          </div>
        )}
      </Sheet>

      {dup && (
        <DuplicateSheet
          key={dup.id}
          source={dup}
          onClose={() => setDup(null)}
          onDone={(id) => navigate(`/admin/cadernetas/${id}`)}
        />
      )}

      <Sheet
        open={!!del}
        onClose={() => setDel(null)}
        title={`Eliminar ${del?.name || 'rascunho'}?`}
      >
        <p className="mb-4 text-[13px] text-tx2">
          O rascunho e todos os cromos que tem são apagados de vez.
        </p>
        <div className="flex gap-2">
          <Button onClick={() => setDel(null)}>Cancelar</Button>
          <Button variant="danger" onClick={() => del && remove(del)}>
            Eliminar
          </Button>
        </div>
      </Sheet>
    </main>
  )
}

function order(s: AlbumStatus) {
  return s === 'draft' ? 0 : s === 'published' ? 1 : 2
}

function MenuItem({
  icon,
  children,
  onClick,
  danger,
}: {
  icon: ReactNode
  children: ReactNode
  onClick: () => void
  danger?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-12 items-center gap-3 rounded px-3 text-left font-semibold ${danger ? 'text-red' : ''}`}
    >
      {icon}
      {children}
    </button>
  )
}

function DuplicateSheet({
  source,
  onClose,
  onDone,
}: {
  source: Album
  onClose: () => void
  onDone: (id: string) => void
}) {
  const [name, setName] = useState(`${source.name} (cópia)`)
  const [season, setSeason] = useState(source.season)
  const [withStickers, setWithStickers] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)

  async function create() {
    setBusy(true)
    const id = newAlbumId(`${name} ${season}`)
    const data: AlbumData = finalizeAlbum({
      name: name.trim(),
      season: season.trim(),
      publisher: source.publisher,
      status: 'draft',
      sections: source.sections,
      types: source.types,
      stickers: withStickers ? source.stickers : [],
      totalStickers: 0,
      version: 0,
      ...(source.icon ? { icon: source.icon } : {}),
    })
    try {
      // Os clubes repetem-se de época para época: os logos também passam para a cópia.
      const logos = await getDoc(logosRef(source.id)).catch(() => null)
      const batch = writeBatch(db)
      batch.set(doc(db, 'albums', id), { ...storedAlbum(data), updatedAt: serverTimestamp() })
      if (logos?.exists()) batch.set(logosRef(id), logos.data())
      await batch.commit()
      onDone(id)
    } catch (err) {
      reportError(err)
      setError(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet open onClose={onClose} title="Duplicar como nova época">
      <p className="mb-4 text-[13px] text-tx2">
        Copia as secções e os tipos de cromo para um rascunho novo. É a forma mais rápida de criar a
        época seguinte.
      </p>
      <div className="flex flex-col gap-3">
        <Field label="Nome" value={name} onChange={(e) => setName(e.target.value)} />
        <Field
          label="Época"
          value={season}
          placeholder="2027/28"
          onChange={(e) => setSeason(e.target.value)}
        />
        <label className="flex min-h-12 items-center gap-3">
          <input
            type="checkbox"
            checked={withStickers}
            onChange={(e) => setWithStickers(e.target.checked)}
            className="size-5 accent-pri"
          />
          <span>
            Copiar também os cromos <span className="text-tx3">({source.stickers.length})</span>
          </span>
        </label>
        {error && <Banner tone="error">Não foi possível duplicar. Tenta outra vez.</Banner>}
        <Button variant="pri" disabled={busy || !name.trim()} onClick={create}>
          {busy ? 'A criar…' : 'Criar rascunho'}
        </Button>
      </div>
    </Sheet>
  )
}
