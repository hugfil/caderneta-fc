import {
  collection as coll,
  deleteField,
  doc,
  FieldPath,
  getDoc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAuth } from '../auth/context'
import { toAlbum, type Album, type AlbumData } from '../lib/album'
import { db } from '../lib/firebase'
import { countsAfterUndo, tally, type PackSummary } from '../lib/pack'
import { UserDataContext, type CollectionDoc, type Pack, type UserDataState } from './context'

/** Quantas saquetas recentes se mostram no Início (cada uma custa 1 leitura). */
const RECENT_PACKS = 3

/**
 * Dados do utilizador com listeners em tempo real e cache offline:
 * perfil (users/{uid}) → caderneta ativa (albums/{id}, 1 documento) → coleção (1 documento).
 */
export function UserDataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const uid = user!.uid

  const [profileLoaded, setProfileLoaded] = useState(false)
  const [activeAlbumId, setActiveAlbumId] = useState<string | null>(null)
  const [album, setAlbum] = useState<{ id: string; data: Album | null } | null>(null)
  const [collection, setCollection] = useState<{ id: string; data: CollectionDoc | null } | null>(
    null,
  )

  useEffect(
    () =>
      onSnapshot(
        doc(db, 'users', uid),
        (snap) => {
          setActiveAlbumId((snap.get('activeAlbumId') as string | undefined) ?? null)
          setProfileLoaded(true)
        },
        (err) => {
          console.error('Perfil', err)
          setProfileLoaded(true)
        },
      ),
    [uid],
  )

  useEffect(() => {
    if (!activeAlbumId) return
    return onSnapshot(
      doc(db, 'albums', activeAlbumId),
      (snap) =>
        setAlbum({
          id: activeAlbumId,
          data: snap.exists() ? toAlbum(snap.id, snap.data() as AlbumData) : null,
        }),
      (err) => {
        console.error('Caderneta', err)
        setAlbum({ id: activeAlbumId, data: null })
      },
    )
  }, [activeAlbumId])

  useEffect(() => {
    if (!activeAlbumId) return
    return onSnapshot(
      doc(db, 'users', uid, 'collections', activeAlbumId),
      (snap) =>
        setCollection({
          id: activeAlbumId,
          data: snap.exists()
            ? {
                counts: (snap.get('counts') as CollectionDoc['counts']) ?? {},
                status: snap.get('status') ?? 'active',
              }
            : null,
        }),
      (err) => {
        console.error('Coleção', err)
        setCollection({ id: activeAlbumId, data: null })
      },
    )
  }, [uid, activeAlbumId])

  // Últimas saquetas: subcoleção da coleção, ordenada pela hora do telemóvel (funciona offline).
  const [packs, setPacks] = useState<{ id: string; list: Pack[] } | null>(null)
  useEffect(() => {
    if (!activeAlbumId) return
    return onSnapshot(
      query(
        coll(db, 'users', uid, 'collections', activeAlbumId, 'packs'),
        orderBy('createdAt', 'desc'),
        limit(RECENT_PACKS),
      ),
      { includeMetadataChanges: true },
      (snap) =>
        setPacks({
          id: activeAlbumId,
          list: snap.docs.map((d) => ({
            id: d.id,
            numbers: (d.get('numbers') as string[]) ?? [],
            new: d.get('new') ?? 0,
            dup: d.get('dup') ?? 0,
            special: d.get('special') ?? 0,
            createdAt: (d.get('createdAt') as Timestamp | undefined)?.toDate() ?? new Date(),
            pending: d.metadata.hasPendingWrites,
          })),
        }),
      (err) => console.error('Saquetas', err),
    )
  }, [uid, activeAlbumId])

  const startAlbum = useCallback(
    async (albumId: string) => {
      const ref = doc(db, 'users', uid, 'collections', albumId)
      const snap = await getDoc(ref).catch(() => null)
      // merge: nunca apaga contagens que já existam (mesmo offline, sem a coleção em cache).
      // Sem await nas escritas: offline só resolvem quando houver rede, mas a cache atualiza logo.
      setDoc(
        ref,
        snap && !snap.exists()
          ? {
              counts: {},
              status: 'active',
              startedAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            }
          : { status: 'active', updatedAt: serverTimestamp() },
        { merge: true },
      ).catch((err) => console.error('Coleção', err))
      updateDoc(doc(db, 'users', uid), { activeAlbumId: albumId }).catch((err) =>
        console.error('Perfil', err),
      )
    },
    [uid],
  )

  const setCount = useCallback(
    (n: string, value: number) => {
      if (!activeAlbumId) return
      const v = Math.max(0, Math.min(99, Math.round(value)))
      // Atualização otimista: o listener volta a confirmar com o valor do servidor/cache.
      setCollection((c) =>
        c && c.data && c.id === activeAlbumId
          ? { ...c, data: { ...c.data, counts: withCount(c.data.counts, n, v) } }
          : c,
      )
      // FieldPath porque um número pode ter caracteres especiais (ex.: "P.1").
      updateDoc(
        doc(db, 'users', uid, 'collections', activeAlbumId),
        new FieldPath('counts', n),
        v > 0 ? v : deleteField(),
        'updatedAt',
        serverTimestamp(),
      ).catch((err) => console.error('Não foi possível guardar', err))
    },
    [uid, activeAlbumId],
  )

  const counts = collection?.id === activeAlbumId ? collection?.data?.counts : undefined

  const savePack = useCallback(
    (numbers: string[], summary: PackSummary): Pack | null => {
      if (!activeAlbumId || numbers.length === 0) return null
      const collRef = doc(db, 'users', uid, 'collections', activeAlbumId)
      const packRef = doc(coll(collRef, 'packs'))
      const createdAt = new Date()
      // Um só increment por número: dois iguais na mesma saqueta somam 2.
      const inc: Record<string, ReturnType<typeof increment>> = {}
      for (const [n, k] of tally(numbers)) inc[n] = increment(k)
      const batch = writeBatch(db)
      // set com merge: as chaves do mapa são literais (um número como "P.1" não vira caminho).
      batch.set(collRef, { counts: inc, updatedAt: serverTimestamp() }, { merge: true })
      batch.set(packRef, { numbers, ...summary, createdAt: Timestamp.fromDate(createdAt) })
      // Sem await: offline só resolve com rede, mas a cache local atualiza já.
      batch.commit().catch((err) => console.error('Não foi possível guardar a saqueta', err))
      return { id: packRef.id, numbers, ...summary, createdAt, pending: true }
    },
    [uid, activeAlbumId],
  )

  const undoPack = useCallback(
    (pack: Pick<Pack, 'id' | 'numbers'>) => {
      if (!activeAlbumId) return
      const collRef = doc(db, 'users', uid, 'collections', activeAlbumId)
      const next: Record<string, number | ReturnType<typeof deleteField>> = {}
      for (const [n, v] of Object.entries(countsAfterUndo(pack.numbers, counts ?? {})))
        next[n] = v > 0 ? v : deleteField()
      const batch = writeBatch(db)
      batch.set(collRef, { counts: next, updatedAt: serverTimestamp() }, { merge: true })
      batch.delete(doc(collRef, 'packs', pack.id))
      batch.commit().catch((err) => console.error('Não foi possível desfazer a saqueta', err))
    },
    [uid, activeAlbumId, counts],
  )

  const value = useMemo<UserDataState>(() => {
    const albumNow = album && album.id === activeAlbumId ? album : null
    const collNow = collection && collection.id === activeAlbumId ? collection : null
    return {
      loading: !profileLoaded || (!!activeAlbumId && (!albumNow || !collNow)),
      activeAlbumId,
      album: albumNow?.data ?? null,
      collection: collNow?.data ?? null,
      startAlbum,
      setCount,
      recentPacks: packs && packs.id === activeAlbumId ? packs.list : [],
      savePack,
      undoPack,
    }
  }, [
    profileLoaded,
    activeAlbumId,
    album,
    collection,
    packs,
    startAlbum,
    setCount,
    savePack,
    undoPack,
  ])

  return <UserDataContext.Provider value={value}>{children}</UserDataContext.Provider>
}

function withCount(counts: CollectionDoc['counts'], n: string, v: number) {
  const next = { ...counts }
  if (v > 0) next[n] = v
  else delete next[n]
  return next
}
