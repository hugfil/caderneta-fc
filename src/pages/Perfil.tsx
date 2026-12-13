import { BookOpen, ChevronRight, Library, LogOut, Users, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/context'
import { Button } from '../components/Button'
import { Badge, Bar, ClubBadge } from '../components/ui'
import { useUserData } from '../data/context'
import { albumBadge, progress } from '../lib/album'

export function Perfil() {
  const { user, isAdmin, signOut } = useAuth()
  const { album, collection } = useUserData()
  const initials = (user?.displayName ?? user?.email ?? '?')
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
  const p = album ? progress(album.stickers, collection?.counts ?? {}) : null

  return (
    <section className="flex flex-col gap-6">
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
          <p className="truncate font-d text-[24px] leading-tight font-bold uppercase">
            {user?.displayName ?? 'Colecionador'}
          </p>
          <p className="truncate text-[12px] text-tx2">{user?.email}</p>
        </div>
        {isAdmin && <Badge tone="gold">Admin</Badge>}
      </div>

      <div>
        <SectionTitle
          action={
            <Link to="/cadernetas" className="text-[13px] font-bold text-pri">
              Mudar
            </Link>
          }
        >
          A minha caderneta
        </SectionTitle>
        <div className="rounded-lg border border-line bg-s1">
          {album && p ? (
            <Link to="/caderneta" className="flex min-h-14 items-center gap-3 px-3.5 py-3">
              <ClubBadge label={albumBadge(album)} color="#00F59B" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{album.name}</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="flex-1">
                    <Bar pct={p.pct} />
                  </div>
                  <span className="font-d text-[15px] font-bold text-tx2">{p.pct}%</span>
                </div>
              </div>
              <Badge tone="pri">Ativa</Badge>
            </Link>
          ) : (
            <Item to="/cadernetas" icon={BookOpen} title="Escolher caderneta" />
          )}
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

      <p className="text-[12px] text-tx3">
        Privacidade das trocas e conquistas chegam nas próximas fases.
      </p>
      <Button onClick={signOut}>
        <LogOut size={18} /> Terminar sessão
      </Button>
    </section>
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
        <Icon size={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        {sub && <span className="block text-[12px] text-tx2">{sub}</span>}
      </span>
      <ChevronRight size={18} className="text-tx3" />
    </Link>
  )
}
