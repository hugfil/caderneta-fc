import { collection, getDocs, query, where } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { toAlbum, type Album, type AlbumData } from '../lib/album'
import { db } from '../lib/firebase'
import { reportError } from '../lib/status'

// Catálogo das cadernetas publicadas e arquivadas, lido uma vez por sessão (1 leitura por caderneta)
// e partilhado entre o Início, o Perfil e o ecrã de escolher caderneta.
let cache: Promise<Album[]> | null = null

function load(fresh: boolean) {
  if (!cache || fresh) {
    const p = getDocs(
      query(collection(db, 'albums'), where('status', 'in', ['published', 'archived'])),
    ).then((snap) => snap.docs.map((d) => toAlbum(d.id, d.data() as AlbumData)))
    p.catch(() => {
      if (cache === p) cache = null
    })
    cache = p
  }
  return cache
}

/**
 * @param enabled false = não lê nada (ex.: só há uma caderneta começada).
 * @param fresh true = volta a ler do servidor (ex.: ao abrir a lista de cadernetas).
 */
export function useAlbums(enabled = true, fresh = false) {
  const [state, setState] = useState<{ albums: Album[] | null; error: boolean }>({
    albums: null,
    error: false,
  })
  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    load(fresh)
      .then((albums) => !cancelled && setState({ albums, error: false }))
      .catch((err) => {
        reportError('Cadernetas', err)
        if (!cancelled) setState({ albums: null, error: true })
      })
    return () => {
      cancelled = true
    }
  }, [enabled, fresh])
  return state
}
