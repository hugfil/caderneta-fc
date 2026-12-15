import {
  BookOpen,
  ChevronRight,
  CircleCheck,
  CloudOff,
  History,
  Layers,
  Plus,
  Search,
  Share,
  Star,
  Trophy,
  Undo2,
} from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Button } from '../components/Button'
import { ExportList } from '../components/ExportList'
import { Sheet } from '../components/Sheet'
import { Toast } from '../components/Toast'
import { useWide } from '../components/useWide'
import { Badge, Bar, ClubBadge, ProgressRing } from '../components/ui'
import { useUserData, type Pack } from '../data/context'
import { useAlbums } from '../data/useAlbums'
import {
  albumBadge,
  progress,
  specialTypeIds,
  typeGroupKey,
  type Album,
  type Counts,
} from '../lib/album'
import { TypeIcon } from '../components/TypeIcon'
import { typeStyle } from '../lib/typeStyle'
import { useAchievements } from '../data/useAchievements'
import { nextAchievement, sectionStats, specialStats, visibleAchievements } from '../lib/stats'
import { packWhen } from '../lib/pack'
import { WeakPasswordNotice } from '../components/WeakPasswordNotice'

/** Quantos clubes se mostram antes de "Ver os N". */
const CLUBS_PREVIEW = 5

export function Inicio() {
  const { album, collection, loading, profile } = useUserData()
  const first = profile.displayName.split(' ')[0]
  const title = first ? `Olá, ${first}` : 'Início'

  if (loading) return <div className="h-40 animate-pulse rounded-lg bg-s1" />

  if (!album) {
    return (
      <section className="flex flex-col gap-4">
        <h1 className="font-d text-[32px] leading-none font-bold uppercase">{title}</h1>
        <WeakPasswordNotice />
        <div className="flex flex-col items-center gap-3 rounded-lg border border-line bg-s1 px-6 py-10 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-s2 text-tx2">
            <BookOpen size={26} />
          </span>
          <p className="max-w-xs text-tx2">Escolhe a caderneta que estás a fazer para começar.</p>
          <Link
            to="/cadernetas"
            className="inline-flex h-12 items-center rounded bg-pri px-5 font-bold text-on-pri"
          >
            Escolher caderneta
          </Link>
        </div>
      </section>
    )
  }

  return <Dashboard album={album} counts={collection?.counts ?? {}} title={title} />
}

function Dashboard({ album, counts, title }: { album: Album; counts: Counts; title: string }) {
  const wide = useWide()
  const [sharing, setSharing] = useState(false)
  const [allClubs, setAllClubs] = useState(false)
  const p = useMemo(() => progress(album.stickers, counts), [album, counts])
  const specials = useMemo(() => {
    const ids = specialTypeIds(album)
    return progress(
      album.stickers.filter((s) => ids.has(s.type)),
      counts,
    )
  }, [album, counts])
  const clubs = useMemo(() => sectionStats(album, counts), [album, counts])
  const special = useMemo(() => specialStats(album, counts), [album, counts])
  const allAch = useAchievements()
  const ach = useMemo(() => visibleAchievements(allAch), [allAch])
  const achDone = ach.filter((a) => a.done).length
  const next = nextAchievement(ach)
  const shownClubs = allClubs ? clubs : clubs.slice(0, CLUBS_PREVIEW)

  return (
    <section className="flex flex-col gap-3">
      <h1 className="font-d text-[32px] leading-none font-bold uppercase">{title}</h1>
      <WeakPasswordNotice />

      {/* Telemóvel: uma coluna. Tablet e computador: resumo à esquerda, clubes à direita. */}
      <div className="flex flex-col gap-3 md:grid md:grid-cols-2 md:items-start md:gap-6">
        <div className="flex flex-col gap-3">
          <Link
            to="/caderneta"
            className="flex items-center gap-4 rounded-lg border border-line bg-s1 p-4"
          >
            <ProgressRing pct={p.pct} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-bold tracking-wider text-tx3 uppercase">
                {album.name}
              </p>
              <p className="font-d text-[40px] leading-none font-bold">
                {p.have}
                <span className="text-[22px] text-tx3"> / {p.total}</span>
              </p>
              <p className="mt-0.5 text-[13px] text-tx2">
                {p.missing === 0 ? (
                  <span className="font-bold text-gold">Caderneta completa!</span>
                ) : (
                  <>
                    Faltam <b className="text-tx">{p.missing}</b> para fechar
                  </>
                )}
              </p>
            </div>
          </Link>

          <div className="grid grid-cols-3 gap-2">
            <Stat
              to="/caderneta?f=missing"
              icon={<Search size={16} />}
              value={p.missing}
              label="Em falta"
            />
            <Stat
              to="/caderneta?f=dups"
              icon={<Layers size={16} className="text-cyan" />}
              value={p.dups}
              label="Repetidos"
              className="text-cyan"
            />
            <Stat
              to="/caderneta?esp=1"
              icon={<Star size={16} className="text-gold" />}
              value={
                <>
                  {specials.have}
                  <span className="text-[16px] text-tx3">/{specials.total}</span>
                </>
              }
              label="Especiais"
              className="text-gold"
            />
          </div>

          <div className="flex gap-2">
            <Link
              to="/registo"
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded bg-pri px-4 text-[15px] font-bold text-on-pri shadow-[0_6px_16px_-8px_var(--color-glow)] transition-transform active:scale-[.98]"
            >
              <Plus size={20} strokeWidth={2.6} />
              Registar saqueta
            </Link>
            <button
              type="button"
              aria-label="Partilhar lista de repetidos e faltas"
              onClick={() => setSharing(true)}
              className="grid h-12 w-14 shrink-0 place-items-center rounded border border-line bg-s2 text-tx"
            >
              <Share size={20} />
            </button>
          </div>

          <Link
            to="/conquistas"
            className="flex items-center gap-3 rounded-lg border border-line bg-s1 px-3.5 py-3"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-gold/14 text-gold">
              <Trophy size={20} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">
                {achDone} {achDone === 1 ? 'conquista' : 'conquistas'}{' '}
                <span className="text-tx3">de {ach.length}</span>
              </span>
              <span className="block truncate text-[12px] text-tx2">
                {next
                  ? `Próxima: ${next.title} (${next.have}/${next.total})`
                  : 'Fizeste todas. Lenda!'}
              </span>
            </span>
            <ChevronRight size={18} className="text-tx3" />
          </Link>
          {wide && <UltimasSaquetas />}
        </div>

        <div className="flex flex-col gap-3">
          {clubs.length > 0 && (
            <div>
              <SectionHead
                action={
                  clubs.length > CLUBS_PREVIEW && (
                    <button
                      type="button"
                      onClick={() => setAllClubs((v) => !v)}
                      className="text-[13px] font-bold text-pri"
                    >
                      {allClubs ? 'Ver menos' : `Ver as ${clubs.length}`}
                    </button>
                  )
                }
              >
                Por clube
              </SectionHead>
              <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-s1">
                {shownClubs.map((c) => (
                  <li key={c.id}>
                    <Link
                      to={`/caderneta?sec=${encodeURIComponent(c.id)}`}
                      className="flex items-center gap-3 px-3.5 py-2.5"
                    >
                      <ClubBadge
                        label={c.id}
                        color={c.color}
                        color2={c.color2}
                        pattern={c.pattern}
                        image={c.logo}
                        className="h-9 w-11 text-[13px]"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="truncate font-semibold">{c.name}</p>
                          <span
                            className={`flex shrink-0 items-center gap-1 font-d text-[15px] font-bold ${c.missing === 0 ? 'text-pri' : 'text-tx2'}`}
                          >
                            {c.missing === 0 && (
                              <CircleCheck size={14} strokeWidth={2.4} aria-label="Completo" />
                            )}
                            {c.have}/{c.total}
                          </span>
                        </div>
                        <div className="mt-1.5">
                          <Bar pct={c.pct} />
                        </div>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {special.length > 0 && (
            <div>
              <SectionHead>Séries e especiais</SectionHead>
              <div className="flex flex-col rounded-lg border border-line bg-s1 px-3.5 py-1">
                {special.map((c) => (
                  <Link
                    key={c.id}
                    to={
                      c.type?.place === 'own'
                        ? `/caderneta?sec=${typeGroupKey(c.id)}`
                        : '/caderneta?esp=1'
                    }
                    style={c.type ? typeStyle(c.type) : undefined}
                    className={`block py-2 ${c.type ? 'cfc-type' : ''}`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="flex min-w-0 items-center gap-1.5 truncate font-semibold">
                        {c.type ? (
                          <TypeIcon
                            icon={c.type.icon}
                            size={14}
                            className="shrink-0 text-[var(--type-ink)]"
                          />
                        ) : (
                          <Star size={14} className="shrink-0 text-gold" />
                        )}
                        {c.name}
                      </p>
                      <span
                        className={`shrink-0 font-d text-[15px] font-bold ${c.type ? 'text-[var(--type-ink)]' : 'text-gold'}`}
                      >
                        {c.have}/{c.total}
                      </span>
                    </div>
                    <div className="mt-1.5">
                      <Bar pct={c.pct} tone={c.type ? 'type' : 'gold'} />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
          {!wide && <UltimasSaquetas />}
          <MinhasCadernetas />
        </div>
      </div>

      <Sheet open={sharing} onClose={() => setSharing(false)} title="Partilhar a minha lista">
        <ExportList album={album} counts={counts} />
      </Sheet>
    </section>
  )
}

/** Outras cadernetas que comecei (só aparece se houver mais do que uma). */
function MinhasCadernetas() {
  const { activeAlbumId, collections, startAlbum } = useUserData()
  const others = Object.keys(collections).filter((id) => id !== activeAlbumId)
  const { albums } = useAlbums(others.length > 0)
  if (others.length === 0 || !albums) return null
  const list = albums
    .filter((a) => others.includes(a.id))
    .map((a) => ({
      a,
      p: progress(a.stickers, collections[a.id].counts),
      st: collections[a.id].status,
    }))
    .sort((x, y) => Number(x.st === 'closed') - Number(y.st === 'closed') || y.p.pct - x.p.pct)
  if (list.length === 0) return null

  return (
    <div>
      <SectionHead
        action={
          <Link to="/cadernetas" className="text-[13px] font-bold text-pri">
            + Adicionar
          </Link>
        }
      >
        Outras cadernetas
      </SectionHead>
      <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-s1">
        {list.map(({ a, p, st }) => (
          <li key={a.id}>
            <button
              type="button"
              onClick={() => startAlbum(a.id)}
              className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left"
            >
              <ClubBadge fit label={albumBadge(a)} image={a.icon} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{a.name}</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="flex-1">
                    <Bar pct={p.pct} tone={p.pct === 100 ? 'gold' : 'pri'} />
                  </div>
                  <span className="font-d text-[14px] font-bold text-tx2">{p.pct}%</span>
                </div>
              </div>
              {st === 'closed' ? <Badge>Fechada</Badge> : <Badge tone="mute">Abrir</Badge>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function SectionHead({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mt-3 mb-2 flex items-center justify-between">
      <h2 className="font-d text-[18px] font-bold tracking-[.03em] uppercase">{children}</h2>
      {action}
    </div>
  )
}

function UltimasSaquetas() {
  const { recentPacks, undoPack } = useUserData()
  const [confirm, setConfirm] = useState<Pack | null>(null)
  const [undone, setUndone] = useState(0)

  if (recentPacks.length === 0) return null

  const undo = (p: Pack) => {
    undoPack(p)
    setConfirm(null)
    setUndone((x) => x + 1)
  }

  return (
    <div>
      <SectionHead>Últimas saquetas</SectionHead>
      <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-s1">
        {recentPacks.map((p) => (
          <li key={p.id} className="flex items-center gap-3 py-2.5 pr-1.5 pl-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-s2 text-tx2">
              <History size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">
                {packWhen(p.createdAt)} · {p.numbers.length}{' '}
                {p.numbers.length === 1 ? 'cromo' : 'cromos'}
              </p>
              <p className="truncate text-[12px] text-tx2">
                {[
                  p.new > 0 && (
                    <span key="n" className="text-pri">
                      {p.new} {p.new === 1 ? 'novo' : 'novos'}
                    </span>
                  ),
                  p.dup > 0 && (
                    <span key="d" className="text-cyan">
                      {p.dup} {p.dup === 1 ? 'repetido' : 'repetidos'}
                    </span>
                  ),
                  p.special > 0 && (
                    <span key="s" className="text-gold">
                      {p.special} {p.special === 1 ? 'especial' : 'especiais'}
                    </span>
                  ),
                ]
                  .filter(Boolean)
                  .flatMap((el, i) => (i ? [' · ', el] : [el]))}
                {p.pending && (
                  <span className="ml-1.5 inline-flex items-center gap-1 text-amber">
                    <CloudOff size={12} /> por sincronizar
                  </span>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                p.createdAt.toDateString() === new Date().toDateString() ? undo(p) : setConfirm(p)
              }
              className="flex h-11 shrink-0 items-center gap-1.5 rounded px-2.5 text-[13px] font-bold text-tx2"
            >
              <Undo2 size={16} />
              Desfazer
            </button>
          </li>
        ))}
      </ul>

      <Sheet
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={
          confirm
            ? `Desfazer a saqueta de ${packWhen(confirm.createdAt).split(',')[0].toLowerCase()}?`
            : ''
        }
      >
        {confirm && (
          <>
            <p className="mb-4 text-tx2">
              Os {confirm.numbers.length} cromos desta saqueta saem da caderneta (
              {confirm.numbers.map((n) => `#${n}`).join(', ')}).
            </p>
            <div className="flex gap-2">
              <Button onClick={() => setConfirm(null)}>Cancelar</Button>
              <Button variant="danger" onClick={() => undo(confirm)}>
                Desfazer
              </Button>
            </div>
          </>
        )}
      </Sheet>

      {undone > 0 && (
        <Toast
          key={undone}
          title="Saqueta desfeita"
          tone="info"
          duration={3000}
          onClose={() => setUndone(0)}
        />
      )}
    </div>
  )
}

function Stat({
  to,
  icon,
  value,
  label,
  className = '',
}: {
  to: string
  icon: ReactNode
  value: ReactNode
  label: string
  className?: string
}) {
  return (
    <Link
      to={to}
      className="flex flex-col items-center gap-1 rounded-lg border border-line bg-s1 py-3 text-tx2"
    >
      {icon}
      <span className={`font-d text-[26px] leading-none font-bold text-tx ${className}`}>
        {value}
      </span>
      <span className="text-[11px] font-bold tracking-wider text-tx3 uppercase">{label}</span>
    </Link>
  )
}
