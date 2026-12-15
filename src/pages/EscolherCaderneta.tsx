import { Check, Library, Plus, Zap } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../auth/context'
import { Button } from '../components/Button'
import { Badge, Banner, Bar, ClubBadge, EmptyState, TopBar } from '../components/ui'
import { useUserData } from '../data/context'
import { useAlbums } from '../data/useAlbums'
import { albumBadge, progress, type Counts } from '../lib/album'

/** Escolher a caderneta ativa entre as publicadas (e as arquivadas que já comecei). */
export function EscolherCaderneta() {
  const { activeAlbumId, startAlbum, collections } = useUserData()
  const { isAdmin } = useAuth()
  const navigate = useNavigate()
  const { albums: all, error } = useAlbums(true, true)
  const [selected, setSelected] = useState<string | null>(null)

  // As publicadas e as arquivadas que já comecei; as mais recentes primeiro.
  const albums = useMemo(
    () =>
      all
        ?.filter((a) => a.status === 'published' || a.id in collections)
        .sort(
          (a, b) => (b.season || '').localeCompare(a.season || '') || a.name.localeCompare(b.name),
        ) ?? null,
    [all, collections],
  )
  const mine: Record<string, Counts> = Object.fromEntries(
    Object.entries(collections).map(([id, c]) => [id, c.counts]),
  )

  const current = selected ?? activeAlbumId
  const chosen = albums?.find((a) => a.id === current)
  const isNew = !!chosen && !(chosen.id in mine)

  function confirm() {
    if (!chosen) return
    startAlbum(chosen.id)
    navigate('/caderneta')
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col px-4 pb-28">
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
            {isAdmin ? (
              <>
                <p>
                  Ainda não publicaste nenhuma caderneta. Cria a primeira no editor e publica-a.
                </p>
                <Button
                  variant="pri"
                  className="mt-4"
                  onClick={() => navigate('/admin/cadernetas/nova')}
                >
                  <Plus size={20} /> Criar caderneta
                </Button>
              </>
            ) : (
              'Quem gere a app ainda não publicou nenhuma caderneta.'
            )}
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
              className={`flex w-full items-center gap-3 rounded-lg border p-4 text-left ${on ? 'border-pri bg-[linear-gradient(120deg,color-mix(in_srgb,var(--color-pri)_12%,transparent),var(--color-s1)_60%)]' : 'border-line bg-s1'}`}
            >
              <ClubBadge
                fit
                label={albumBadge(a)}
                image={a.icon}
                accent={on}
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

      {isAdmin && !!albums?.length && (
        <Link
          to="/admin/cadernetas"
          className="mt-4 flex min-h-12 items-center justify-center gap-2 font-semibold text-pri"
        >
          <Plus size={18} /> Criar ou editar cadernetas
        </Link>
      )}

      {isNew && (
        <div className="mt-4">
          <Banner tone="info" icon={<Zap size={16} className="text-cyan" />}>
            Já tens cromos colados? Depois de começar, usa o <b>Registo rápido</b> para os meter
            todos de uma vez.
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
    </main>
  )
}
