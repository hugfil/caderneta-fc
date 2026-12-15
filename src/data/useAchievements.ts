import { useMemo } from 'react'
import { useAuth } from '../auth/context'
import { achievements, type Achievement } from '../lib/stats'
import { useUserData } from './context'
import { useTrades } from './tradesContext'

/**
 * Conquistas da caderneta ativa: coleção, contadores guardados (saquetas e sorte) e as trocas
 * concluídas nesta caderneta. Lista vazia sem caderneta.
 */
export function useAchievements(): Achievement[] {
  const { user } = useAuth()
  const uid = user?.uid
  const { album, collection } = useUserData()
  const { trades } = useTrades()
  return useMemo(() => {
    if (!album) return []
    let done = 0
    let given = 0
    for (const t of trades) {
      if (t.status !== 'completed' || t.albumId !== album.id) continue
      done++
      given += t.fromUid === uid ? t.give.length : t.get.length
    }
    return achievements(album, collection?.counts ?? {}, {
      stats: collection?.stats,
      trades: { done, given },
    })
  }, [album, collection, trades, uid])
}
