import { collection, getDocs, query, where } from 'firebase/firestore'
import { Check, Library, Zap } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../auth/context'
import { Button } from '../components/Button'
import { Badge, Banner, Bar, ClubBadge, EmptyState, TopBar } from '../components/ui'
import { useUserData } from '../data/context'
import {
  albumBadge,
  progress,
  toAlbum,
  type Album,
  type AlbumData,
  type Counts,
} from '../lib/album'
import { db } from '../lib/firebase'

/** Escolher a caderneta ativa entre as publicadas (e as arquivadas que já comecei). */
export function EscolherCaderneta() {
  const { user } = useAuth()
  const { activeAlbumId, startAlbum } = useUserData()
  const navigate = useNavigate()
  const [albums, setAlbums] = useState<Album[] | null>(null)
  const [mine, setMine] = useState<Record<string, Counts>>({})
  const [error, setError] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([
      getDocs(query(collection(db, 'albums'), where('status', 'in', ['published', 'archived']))),
      getDocs(collection(db, 'users', user!.uid, 'collections')),
    ])
      .then(([albumsSnap, collSnap]) => {
        if (cancelled) return
        const counts: Record<string, Counts> = {}
        collSnap.forEach((d) => (counts[d.id] = (d.get('counts') as Counts) ?? {}))
        const list = albumsSnap.docs
          .map((d) => toAlbum(d.id, d.data() as AlbumData))
          .filter((a) => a.status === 'published' || a.id in counts)
          .sort(
            (a, b) =>
              (b.season || '').localeCompare(a.season || '') || a.name.localeCompare(b.name),
          )
        setMine(counts)
        setAlbums(list)
      })
      .catch((err) => {
        console.error(err)
        if (!cancelled) setError(true)
      })
    return () => {
      cancelled = true
    }
  }, [user])

  const current = selected ?? activeAlbumId
  const chosen = albums?.find((a) => a.id === current)
  const isNew = !!chosen && !(chosen.id in mine)

  function confirm() {
    if (!chosen) return
    startAlbum(chosen.id)
    navigate('/caderneta')
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-4 pb-28">
      <TopBar title="Cadernetas" back="/" />
      <p className="mt-2 text-tx2">
        Escolhe a caderneta que estás a fazer. Podes mudar quando quiseres: o que já registaste fica
        guardado.
      </p>

      <div className="mt-5 flex flex-col gap-3">
        {error && (
          <Banner tone="error">Não foi possível carregar as cadernetas. Verifica a rede.</Banner>
        )}
        {!albums &&
          !error &&
          Array.from({ length: 2 }, (_, i) => (
            <div key={i} className="h-[92px] animate-pulse rounded-lg bg-s1" />
          ))}
        {albums?.length === 0 && (
          <EmptyState icon={<Library size={26} />} title="Ainda não há cadernetas">
            Quem gere a app ainda não publicou nenhuma caderneta.
          </EmptyState>
        )}
        {albums?.map((a) => {
          const on = a.id === current
          const p = a.id in mine ? progress(a.stickers, mine[a.id]) : null
          const specials = a.stickers.filter((s) => s.type).length
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => setSelected(a.id)}
              aria-pressed={on}
              className={`flex w-full items-center gap-3 rounded-lg border p-4 text-left ${on ? 'border-pri bg-[linear-gradient(120deg,rgba(0,245,155,.12),var(--color-s1)_60%)]' : 'border-line bg-s1'}`}
            >
              <ClubBadge
                label={albumBadge(a)}
                color={on ? '#00F59B' : undefined}
                className="h-16 w-[52px] rounded-[12px] text-[20px]"
              />
              <div className="min-w-0 flex-1">
                <p className="font-d text-[20px] leading-[1.1] font-bold uppercase">{a.name}</p>
                <p className="text-[12px] text-tx2">
                  {a.stickers.length} cromos{specials ? ` (${specials} especiais)` : ''} ·{' '}
                  {a.sections.length} secções
                </p>
                <div className="mt-1.5 flex items-center gap-2">
                  {a.id === activeAlbumId && <Badge tone="pri">Ativa</Badge>}
                  {a.status === 'archived' && <Badge>Arquivada</Badge>}
                  {!p && <Badge tone="cyan">Nova</Badge>}
                  {p && (
                    <div className="flex flex-1 items-center gap-2">
                      <div className="flex-1">
                        <Bar pct={p.pct} />
                      </div>
                      <span className="font-d text-[15px] font-bold text-tx2">{p.pct}%</span>
                    </div>
                  )}
                </div>
              </div>
              {on ? (
                <Check size={22} className="shrink-0 text-pri" />
              ) : (
                <span className="size-[22px] shrink-0 rounded-full border-2 border-s3" />
              )}
            </button>
          )
        })}
      </div>

      {isNew && (
        <div className="mt-4">
          <Banner tone="info" icon={<Zap size={16} className="text-cyan" />}>
            Já tens cromos colados? Abre a caderneta e toca em cada cromo para o marcar. O registo
            rápido de saquetas chega na próxima fase.
          </Banner>
        </div>
      )}

      {chosen && chosen.id !== activeAlbumId && (
        <div className="fixed inset-x-0 bottom-0 mx-auto max-w-xl px-4 pb-[max(env(safe-area-inset-bottom),20px)]">
          <Button variant="pri" onClick={confirm}>
            {isNew ? `Começar ${chosen.name}` : `Mudar para ${chosen.name}`}
          </Button>
        </div>
      )}
    </div>
  )
}
