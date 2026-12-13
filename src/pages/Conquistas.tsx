import { BookOpen, Flag, Star, Trophy, type LucideIcon } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { Bar, EmptyState, TopBar } from '../components/ui'
import { useUserData } from '../data/context'
import { achievements, sortAchievements, type AchievementKind } from '../lib/stats'

const ICON: Record<AchievementKind, LucideIcon> = {
  album: Trophy,
  category: Star,
  section: Flag,
  milestone: BookOpen,
}

/** Conquistas da caderneta ativa: clubes, especiais e caderneta completos, e marcos de progresso. */
export function Conquistas() {
  const { album, collection, loading } = useUserData()
  const list = useMemo(
    () => (album ? sortAchievements(achievements(album, collection?.counts ?? {})) : []),
    [album, collection],
  )
  const done = list.filter((a) => a.done).length

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-4 pb-16">
      <TopBar
        title="Conquistas"
        subtitle={album ? <span className="text-tx2">{album.name}</span> : undefined}
        back="/"
      />
      {loading ? (
        <div className="mt-4 h-40 animate-pulse rounded-lg bg-s1" />
      ) : !album ? (
        <div className="mt-4">
          <EmptyState icon={<Trophy size={26} />} title="Sem caderneta">
            <Link to="/cadernetas" className="font-bold text-pri">
              Escolhe uma caderneta
            </Link>{' '}
            para começar a ganhar conquistas.
          </EmptyState>
        </div>
      ) : (
        <>
          <p className="mt-2 text-tx2">
            <b className="font-d text-[22px] text-gold">{done}</b> de {list.length} feitas. Fecha
            clubes, coleções de especiais e a caderneta para ganhar mais.
          </p>
          <ul className="mt-4 flex flex-col divide-y divide-line rounded-lg border border-line bg-s1">
            {list.map((a) => {
              const Icon = ICON[a.kind]
              return (
                <li key={a.id} className="flex items-center gap-3 px-3.5 py-3">
                  <span
                    className={`grid size-10 shrink-0 place-items-center rounded-[12px] ${a.done ? 'bg-gold text-[#231500]' : 'border border-line bg-s2 text-tx3'}`}
                  >
                    <Icon size={20} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={`truncate font-semibold ${a.done ? '' : 'text-tx2'}`}>
                      {a.title}
                    </p>
                    {a.done ? (
                      <p className="truncate text-[12px] text-tx2">{a.detail}</p>
                    ) : (
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="flex-1">
                          <Bar pct={Math.floor((a.have / a.total) * 100)} tone="gold" />
                        </div>
                        <span className="font-d text-[14px] font-bold text-tx2">
                          {a.have}/{a.total}
                        </span>
                      </div>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </div>
  )
}
