import { Share } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useUserData } from '../data/context'
import { progress } from '../lib/album'
import { shareText } from '../lib/share'
import { useTrades } from '../data/tradesContext'
import { useAchievements } from '../data/useAchievements'
import { bestOf, newlyDone, shareAchievementText, type Achievement } from '../lib/stats'
import { AchievementBadge } from './AchievementBadge'
import { Button } from './Button'
import { Sheet } from './Sheet'

// v2: com as conquistas novas (saquetas, sorte, trocas) a lista recomeça sem celebrar o que já
// estava feito antes da atualização.
const seenKey = (albumId: string) => `cfc:achieved2:${albumId}`

/**
 * Mostra a celebração quando se fecha um clube, uma categoria de especiais, um marco ou a caderneta.
 * O que já foi celebrado fica no telemóvel (localStorage), por isso não repete depois de um Desfazer
 * nem ao voltar do registo rápido. Na primeira vez só regista o estado atual, sem celebrar.
 */
export function Celebracao() {
  const { album, collection } = useUserData()
  const all = useAchievements()
  const { tradesLoading } = useTrades()
  // Espera pelas trocas e pelo contador de saquetas: senão o que já estava feito pareceria novo.
  const ready = album && collection && !tradesLoading && collection.stats.packs !== undefined
  const list = ready ? all : null
  const [show, setShow] = useState<{ a: Achievement; more: number } | null>(null)

  useEffect(() => {
    if (!album || !list) return
    let seen: string[] | null = null
    try {
      seen = JSON.parse(localStorage.getItem(seenKey(album.id)) ?? 'null')
    } catch {
      seen = null
    }
    const fresh = newlyDone(list, seen)
    const done = list.filter((a) => a.done).map((a) => a.id)
    localStorage.setItem(
      seenKey(album.id),
      JSON.stringify([...new Set([...(seen ?? []), ...done])]),
    )
    if (fresh.length === 0) return
    const best = bestOf(fresh)
    // Fora do ciclo de render: o efeito só sincroniza com o localStorage.
    queueMicrotask(() => setShow({ a: best, more: fresh.length - 1 }))
  }, [album, list])

  if (!album || !collection) return null
  const p = progress(album.stickers, collection.counts)

  return (
    <Sheet open={!!show} onClose={() => setShow(null)} label="Conquista">
      {show && (
        <div className="text-center">
          <div className="mx-auto mt-1 mb-3 w-fit animate-[pop_.35s_ease-out] motion-reduce:animate-none">
            <AchievementBadge a={{ ...show.a, done: true }} size="lg" />
          </div>
          <h2 className="font-d text-[30px] leading-none font-bold uppercase">{show.a.title}!</h2>
          <p className="mx-auto mt-2 mb-4 max-w-[300px] text-tx2">
            {show.a.detail}.{' '}
            {p.missing === 0
              ? 'Caderneta fechada. Parabéns!'
              : `Faltam ${p.missing} ${p.missing === 1 ? 'cromo' : 'cromos'} para a caderneta.`}
            {show.more > 0 &&
              ` E mais ${show.more} ${show.more === 1 ? 'conquista' : 'conquistas'} de uma vez.`}
          </p>
          <div className="flex gap-2">
            <Button onClick={() => shareText(shareAchievementText(show.a, album.name))}>
              <Share size={18} /> Partilhar
            </Button>
            <Button variant="pri" onClick={() => setShow(null)}>
              Continuar
            </Button>
          </div>
        </div>
      )}
    </Sheet>
  )
}
