import { doc, onSnapshot } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { db } from '../lib/firebase'
import { isDataImage } from '../lib/image'
import { reportError } from '../lib/status'

/** Documento com os logos das secções de uma caderneta: { [sigla]: dataURL }. */
export const logosRef = (albumId: string) => doc(db, 'albums', albumId, 'assets', 'logos')

export function readLogos(data: Record<string, unknown> | undefined): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [id, url] of Object.entries(data ?? {})) if (isDataImage(url)) out[id] = url
  return out
}

/** Logos da caderneta em tempo real (1 leitura; vem da cache offline quando não há rede). */
export function useAlbumLogos(albumId: string | null) {
  const [state, setState] = useState<{ id: string; logos: Record<string, string> } | null>(null)
  useEffect(() => {
    if (!albumId) return
    return onSnapshot(
      logosRef(albumId),
      (snap) => setState({ id: albumId, logos: readLogos(snap.data()) }),
      (err) => {
        reportError('Logos', err)
        setState({ id: albumId, logos: {} })
      },
    )
  }, [albumId])
  return state && state.id === albumId ? state.logos : null
}
