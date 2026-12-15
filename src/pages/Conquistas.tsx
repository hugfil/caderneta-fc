import { Share, Trophy } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { AchievementBadge } from '../components/AchievementBadge'
import { Button } from '../components/Button'
import { Sheet } from '../components/Sheet'
import { Bar, EmptyState, TopBar } from '../components/ui'
import { useUserData } from '../data/context'
import { useAchievements } from '../data/useAchievements'
import { shareText } from '../lib/share'
import {
  shareAchievementText,
  visibleAchievements,
  type Achievement,
  type AchievementGroup,
} from '../lib/stats'

const GROUPS: [AchievementGroup, string][] = [
  ['progress', 'Progresso'],
  ['clubs', 'Clubes'],
  ['specials', 'Séries e especiais'],
  ['packs', 'Saquetas'],
  ['luck', 'Sorte'],
  ['trades', 'Trocas'],
]

/**
 * Conquistas da caderneta ativa, em crachás por grupo: progresso, clubes, séries e especiais,
 * saquetas, sorte (só as ganhas, são surpresas) e trocas. Tocar num crachá abre o detalhe.
 */
export function Conquistas() {
  const { album, loading } = useUserData()
  const all = useAchievements()
  const list = useMemo(() => visibleAchievements(all), [all])
  const done = list.filter((a) => a.done).length
  const [open, setOpen] = useState<Achievement | null>(null)

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col px-4 pb-16">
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
            <b className="font-d text-[22px] text-gold">{done}</b> de {list.length}{' '}
            {list.length === 1 ? 'feita' : 'feitas'}. Fecha clubes, séries e a caderneta, regista
            saquetas e faz trocas para ganhar mais.
          </p>
          {GROUPS.map(([g, name]) => {
            const items = list.filter((a) => a.group === g)
            if (!items.length) return null
            return (
              <section key={g} className="mt-5">
                <h2 className="mb-2 font-d text-[15px] font-bold tracking-[.05em] text-tx2 uppercase">
                  {name}
                </h2>
                <ul className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-5">
                  {items.map((a) => (
                    <li key={a.id}>
                      <button
                        type="button"
                        onClick={() => setOpen(a)}
                        className="flex w-full flex-col items-center gap-1.5 rounded-lg px-1 py-1 text-center"
                        aria-label={`${a.title}: ${a.done ? 'feita' : `${a.have} de ${a.total}`}`}
                      >
                        <AchievementBadge a={a} />
                        <span
                          className={`line-clamp-2 text-[12px] leading-tight font-semibold ${a.done ? '' : 'text-tx2'}`}
                        >
                          {a.title}
                        </span>
                        {!a.done && (
                          <span className="font-d text-[13px] font-bold text-tx3">
                            {a.have}/{a.total}
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )
          })}
        </>
      )}
      {open && album && (
        <Sheet open onClose={() => setOpen(null)} label={open.title}>
          <div className="text-center">
            <div className="mx-auto mb-3 w-fit">
              <AchievementBadge a={open} size="lg" />
            </div>
            <h2 className="font-d text-[26px] leading-tight font-bold uppercase">{open.title}</h2>
            <p className="mt-1 text-tx2">{open.detail}</p>
            {open.done ? (
              <p className="mt-2 font-semibold text-gold">Feita!</p>
            ) : (
              <div className="mx-auto mt-3 flex max-w-[280px] items-center gap-2">
                <div className="flex-1">
                  <Bar pct={Math.floor((open.have / open.total) * 100)} tone="gold" />
                </div>
                <span className="font-d text-[15px] font-bold text-tx2">
                  {open.have}/{open.total}
                </span>
              </div>
            )}
            <div className="mt-5 flex gap-2">
              {open.done && (
                <Button onClick={() => shareText(shareAchievementText(open, album.name))}>
                  <Share size={18} /> Partilhar
                </Button>
              )}
              <Button variant="pri" onClick={() => setOpen(null)}>
                Fechar
              </Button>
            </div>
          </div>
        </Sheet>
      )}
    </main>
  )
}
