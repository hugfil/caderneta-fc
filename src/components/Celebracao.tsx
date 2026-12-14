import { Share2, Trophy } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useUserData } from '../data/context'
import { progress } from '../lib/album'
import { shareText } from '../lib/share'
import { achievements, newlyDone, shareAchievementText, type Achievement } from '../lib/stats'
import { Button } from './Button'
import { Sheet } from './Sheet'

const RANK = { album: 0, category: 1, section: 2, milestone: 3 } as const
const seenKey = (albumId: string) => `cfc:achieved:${albumId}`

/**
 * Mostra a celebração quando se fecha um clube, uma categoria de especiais, um marco ou a caderneta.
 * O que já foi celebrado fica no telemóvel (localStorage), por isso não repete depois de um Desfazer
 * nem ao voltar do registo rápido. Na primeira vez só regista o estado atual, sem celebrar.
 */
export function Celebracao() {
  const { album, collection } = useUserData()
  const list = useMemo(
    () => (album && collection ? achievements(album, collection.counts) : null),
    [album, collection],
  )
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
    const best = [...fresh].sort((x, y) => RANK[x.kind] - RANK[y.kind])[0]
    // Fora do ciclo de render: o efeito só sincroniza com o localStorage.
    queueMicrotask(() => setShow({ a: best, more: fresh.length - 1 }))
  }, [album, list])

  if (!album || !collection) return null
  const p = progress(album.stickers, collection.counts)

  return (
    <Sheet open={!!show} onClose={() => setShow(null)} label="Conquista">
      {show && (
        <div className="text-center">
          <div className="mx-auto mt-1 mb-3 grid size-[84px] animate-[pop_.35s_ease-out] place-items-center rounded-[26px] bg-gold text-on-gold shadow-[0_12px_40px_-6px_color-mix(in_srgb,var(--color-gold)_60%,transparent)] motion-reduce:animate-none">
            <Trophy size={40} />
          </div>
          <h2 className="font-d text-[30px] leading-none font-bold uppercase">{show.a.title}!</h2>
          <p className="mx-auto mt-2 mb-4 max-w-[300px] text-tx2">
            {show.a.have} de {show.a.total}.{' '}
            {p.missing === 0
              ? 'Caderneta fechada. Parabéns!'
              : `Faltam ${p.missing} ${p.missing === 1 ? 'cromo' : 'cromos'} para a caderneta.`}
            {show.more > 0 &&
              ` E mais ${show.more} ${show.more === 1 ? 'conquista' : 'conquistas'} de uma vez.`}
          </p>
          <div className="flex gap-2">
            <Button onClick={() => shareText(shareAchievementText(show.a, album.name))}>
              <Share2 size={18} /> Partilhar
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
