import {
  BookOpen,
  ChevronRight,
  Download,
  Share,
  ShieldCheck,
  Library,
  LogOut,
  Trophy,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../auth/context'
import { Button } from '../components/Button'
import { Segmented } from '../components/Segmented'
import { Sheet } from '../components/Sheet'
import { Badge, Bar, ClubBadge } from '../components/ui'
import { useUserData } from '../data/context'
import { useTrades } from '../data/tradesContext'
import { useOnline } from '../components/useOnline'
import { useAlbums } from '../data/useAlbums'
import { albumBadge, progress, type Album, type Progress } from '../lib/album'
import { useInstall } from '../lib/install'
import { achievements } from '../lib/stats'
import { useThemePref, type ThemePref } from '../lib/theme'
import { reportError } from '../lib/status'

export function Perfil() {
  const { user, isAdmin, signOut } = useAuth()
  const { album, collection } = useUserData()
  const ach = album ? achievements(album, collection?.counts ?? {}) : []
  const achDone = ach.filter((a) => a.done).length
  const initials = (user?.displayName ?? user?.email ?? '?')
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <section className="flex flex-col gap-6 md:max-w-2xl">
      <div className="flex items-center gap-4 pt-2">
        {user?.photoURL ? (
          <img
            src={user.photoURL}
            alt=""
            referrerPolicy="no-referrer"
            className="size-14 rounded-full object-cover"
          />
        ) : (
          <span className="grid size-14 place-items-center rounded-full bg-s3 font-d text-[22px] font-bold">
            {initials}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-d text-[24px] leading-tight font-bold uppercase">
            {user?.displayName ?? 'Colecionador'}
          </h1>
          <p className="truncate text-[12px] text-tx2">{user?.email}</p>
        </div>
        {isAdmin && <Badge>Admin</Badge>}
      </div>

      <MinhasCadernetas />

      <div>
        <SectionTitle>Conquistas</SectionTitle>
        <div className="rounded-lg border border-line bg-s1">
          <Item
            to="/conquistas"
            icon={Trophy}
            title={album ? `${achDone} de ${ach.length} feitas` : 'Conquistas'}
            sub="Clubes, especiais e caderneta completos"
          />
        </div>
      </div>

      {isAdmin && (
        <div>
          <SectionTitle>Administração</SectionTitle>
          <div className="rounded-lg border border-line bg-s1">
            <Item
              to="/admin/cadernetas"
              icon={Library}
              title="Editor de cadernetas"
              sub="Criar, publicar e duplicar cadernetas"
            />
            <Item
              to="/admin/convidados"
              icon={Users}
              title="Convidados"
              sub="Quem pode entrar na app"
            />
          </div>
        </div>
      )}

      <TrocasPrivacidade />

      <Aspeto />

      <div>
        <SectionTitle>App e dados</SectionTitle>
        <div className="rounded-lg border border-line bg-s1">
          <InstalarApp />
          <Item
            to="/privacidade"
            icon={ShieldCheck}
            title="Privacidade e dados"
            sub="O que guardamos, exportar dados, eliminar conta"
          />
        </div>
      </div>

      <Button onClick={signOut}>
        <LogOut size={18} /> Terminar sessão
      </Button>
    </section>
  )
}

/** Tema claro ou escuro, só neste aparelho. */
function Aspeto() {
  const [pref, setPref] = useThemePref()
  return (
    <div>
      <SectionTitle>Aspeto</SectionTitle>
      <div className="rounded-lg border border-line bg-s1 p-4">
        <p id="tema-label" className="mb-2.5 font-semibold">
          Tema
        </p>
        <Segmented<ThemePref>
          value={pref}
          onChange={setPref}
          options={[
            { value: 'dark', label: 'Escuro' },
            { value: 'light', label: 'Claro' },
            { value: 'system', label: 'Sistema' },
          ]}
        />
        <p className="mt-2 text-[12px] text-tx2">
          {pref === 'system'
            ? 'Segue o modo claro ou escuro do aparelho.'
            : 'Fica guardado só neste aparelho.'}
        </p>
      </div>
    </div>
  )
}

/** Opt-in: aparecer (ou não) nas sugestões de troca dos outros convidados. */
function TrocasPrivacidade() {
  const { tradingEnabled } = useUserData()
  const { setTradingEnabled } = useTrades()
  const online = useOnline()
  const [busy, setBusy] = useState(false)
  const toggle = () => {
    setBusy(true)
    setTradingEnabled(!tradingEnabled)
      .catch((err) => reportError('Trocas', err))
      .finally(() => setBusy(false))
  }
  return (
    <div>
      <SectionTitle>Trocas</SectionTitle>
      <div className="rounded-lg border border-line bg-s1">
        <button
          type="button"
          role="switch"
          aria-checked={tradingEnabled}
          disabled={busy || !online}
          onClick={toggle}
          className="flex min-h-14 w-full items-center gap-3 px-3.5 py-3 text-left disabled:opacity-60"
        >
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">Aparecer nas sugestões de troca</span>
            <span className="block text-[12px] text-tx2">
              Os outros convidados veem os teus repetidos e o que te falta
            </span>
          </span>
          <span
            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${tradingEnabled ? 'bg-pri' : 'bg-s3'}`}
          >
            <span
              className={`absolute top-1 size-5 rounded-full bg-white transition-[left] ${tradingEnabled ? 'left-6' : 'left-1'}`}
            />
          </span>
        </button>
      </div>
    </div>
  )
}

function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between">
      <h2 className="text-[11px] font-bold tracking-wider text-tx3 uppercase">{children}</h2>
      {action}
    </div>
  )
}

function Item({
  to,
  icon: Icon,
  title,
  sub,
}: {
  to: string
  icon: LucideIcon
  title: string
  sub?: string
}) {
  return (
    <Link
      to={to}
      className="flex min-h-14 items-center gap-3 border-t border-line px-3.5 py-2.5 first:border-t-0"
    >
      <span className="grid size-9 place-items-center rounded-[10px] border border-line bg-s2 text-tx2">
        <Icon size={18} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        {sub && <span className="block text-[12px] text-tx2">{sub}</span>}
      </span>
      <ChevronRight size={18} className="text-tx3" aria-hidden />
    </Link>
  )
}

interface Row {
  a: Album
  p: Progress
  closed: boolean
  active: boolean
}

/** Todas as cadernetas que comecei: ativa, em curso, completas e fechadas. */
function MinhasCadernetas() {
  const { album, activeAlbumId, collections, startAlbum, setCollectionStatus } = useUserData()
  const navigate = useNavigate()
  const ids = Object.keys(collections)
  const needCatalog = ids.some((id) => id !== activeAlbumId)
  const { albums } = useAlbums(needCatalog)
  const [open, setOpen] = useState<Row | null>(null)

  const byId = new Map<string, Album>()
  for (const a of albums ?? []) byId.set(a.id, a)
  if (album) byId.set(album.id, album)
  const rows: Row[] = ids
    .map((id) => byId.get(id))
    .filter((a): a is Album => !!a)
    .map((a) => ({
      a,
      p: progress(a.stickers, collections[a.id].counts),
      closed: collections[a.id].status === 'closed',
      active: a.id === activeAlbumId,
    }))
    .sort(
      (x, y) =>
        Number(y.active) - Number(x.active) ||
        Number(x.closed) - Number(y.closed) ||
        y.p.pct - x.p.pct,
    )

  return (
    <div>
      <SectionTitle
        action={
          <Link to="/cadernetas" className="text-[13px] font-bold text-pri">
            + Adicionar
          </Link>
        }
      >
        As minhas cadernetas
      </SectionTitle>
      <div className="rounded-lg border border-line bg-s1">
        {rows.length === 0 && !(needCatalog && !albums) && (
          <Item to="/cadernetas" icon={BookOpen} title="Escolher caderneta" />
        )}
        {needCatalog && !albums && <div className="h-14 animate-pulse" />}
        {rows.map((r) => (
          <button
            key={r.a.id}
            type="button"
            onClick={() => setOpen(r)}
            className="flex min-h-14 w-full items-center gap-3 border-t border-line px-3.5 py-3 text-left first:border-t-0"
          >
            <ClubBadge label={albumBadge(r.a)} accent={r.active} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{r.a.name}</p>
              {r.p.pct === 100 ? (
                <p className="text-[12px] text-gold">Completa</p>
              ) : (
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="flex-1">
                    <Bar pct={r.p.pct} />
                  </div>
                  <span className="font-d text-[15px] font-bold text-tx2">{r.p.pct}%</span>
                </div>
              )}
            </div>
            {r.active ? (
              <Badge tone="pri">Ativa</Badge>
            ) : r.closed ? (
              <Badge>Fechada</Badge>
            ) : (
              <ChevronRight size={18} className="text-tx3" />
            )}
          </button>
        ))}
      </div>

      <Sheet open={!!open} onClose={() => setOpen(null)} title={open?.a.name}>
        {open && (
          <div className="flex flex-col gap-2">
            <p className="mb-2 text-tx2">
              {open.p.have} de {open.p.total} cromos ({open.p.pct}%) · {open.p.dups} repetidos.
              {open.closed &&
                ' Está fechada: não conta para as trocas e fica no fim da lista. Podes reabri-la quando quiseres.'}
            </p>
            {open.active ? (
              <Button variant="pri" onClick={() => navigate('/caderneta')}>
                Abrir caderneta
              </Button>
            ) : (
              <Button
                variant="pri"
                onClick={() => {
                  startAlbum(open.a.id)
                  setOpen(null)
                  navigate('/')
                }}
              >
                Passar a ativa
              </Button>
            )}
            {open.closed ? (
              <Button
                onClick={() => {
                  setCollectionStatus(open.a.id, 'active')
                  setOpen(null)
                }}
              >
                Reabrir
              </Button>
            ) : (
              !open.active && (
                <Button
                  onClick={() => {
                    setCollectionStatus(open.a.id, 'closed')
                    setOpen(null)
                  }}
                >
                  Fechar caderneta
                </Button>
              )
            )}
            {open.active && (
              <p className="text-center text-[12px] text-tx3">
                Para fechar esta caderneta, passa primeiro outra a ativa.
              </p>
            )}
          </div>
        )}
      </Sheet>
    </div>
  )
}

/** Instalar como app (PWA): botão no Chrome/Edge/Android, instruções no iPhone. */
function InstalarApp() {
  const state = useInstall()
  const [iosHelp, setIosHelp] = useState(false)
  if (state.kind === 'installed' || state.kind === 'unavailable') return null
  return (
    <>
      <button
        type="button"
        onClick={() => (state.kind === 'prompt' ? state.install() : setIosHelp(true))}
        className="flex min-h-14 w-full items-center gap-3 px-3.5 py-2.5 text-left"
      >
        <span className="grid size-9 place-items-center rounded-[10px] border border-pri/35 bg-pri/10 text-pri">
          <Download size={18} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Instalar a app</span>
          <span className="block text-[12px] text-tx2">
            Abre como uma app, em ecrã inteiro, e funciona sem rede
          </span>
        </span>
        <ChevronRight size={18} className="text-tx3" aria-hidden />
      </button>
      <Sheet open={iosHelp} onClose={() => setIosHelp(false)} title="Instalar no iPhone">
        <ol className="flex list-decimal flex-col gap-2 pl-5 text-[14px]">
          <li>Abre a app no Safari.</li>
          <li>
            Toca em <Share size={15} className="inline align-[-2px]" aria-label="Partilhar" />{' '}
            <b>Partilhar</b>, em baixo.
          </li>
          <li>
            Escolhe <b>Adicionar ao ecrã principal</b> e depois <b>Adicionar</b>.
          </li>
        </ol>
        <p className="mt-4 text-[13px] text-tx2">
          O ícone da Caderneta FC fica no ecrã principal, como as outras apps.
        </p>
      </Sheet>
    </>
  )
}
