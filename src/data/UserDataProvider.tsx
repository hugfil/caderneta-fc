import {
  collection as coll,
  deleteField,
  doc,
  FieldPath,
  getCountFromServer,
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
import {
  UserDataContext,
  type CollectionDoc,
  type Pack,
  type Profile,
  type UserDataState,
} from './context'
import { updateProfile } from 'firebase/auth'
import { isDataImage } from '../lib/image'
import { reportError, setPendingWrites } from '../lib/status'
import { packLuck, type CollectionStats } from '../lib/stats'
import { useAlbumLogos } from './logos'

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
  const [tradingEnabled, setTradingEnabled] = useState(false)
  const [profileDoc, setProfileDoc] = useState<{
    displayName?: string
    avatar?: string | null
    photoURL?: string | null
    whatsapp?: string | null
  }>({})
  const [album, setAlbum] = useState<{ id: string; data: Album | null } | null>(null)
  const [collections, setCollections] = useState<Record<string, CollectionDoc> | null>(null)

  useEffect(
    () =>
      onSnapshot(
        doc(db, 'users', uid),
        (snap) => {
          setActiveAlbumId((snap.get('activeAlbumId') as string | undefined) ?? null)
          setTradingEnabled(snap.get('tradingEnabled') === true)
          setProfileDoc({
            displayName: snap.get('displayName'),
            avatar: snap.get('avatar') ?? null,
            // Sem campo (perfis antigos): usa a foto da conta.
            photoURL: snap.get('photoURL'),
            // Só conta com a declaração de 16+ feita.
            whatsapp: snap.get('whatsappAdultAt') ? (snap.get('whatsapp') ?? null) : null,
          })
          setProfileLoaded(true)
        },
        (err) => {
          reportError('Perfil', err)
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
        reportError('Caderneta', err)
        setAlbum({ id: activeAlbumId, data: null })
      },
    )
  }, [activeAlbumId])

  // Todas as coleções do utilizador (uma por caderneta começada): poucos documentos pequenos.
  // Dá a coleção ativa e o progresso das outras cadernetas no Início e no Perfil.
  useEffect(
    () =>
      onSnapshot(
        coll(db, 'users', uid, 'collections'),
        // Com metadados: sabe-se quando há alterações só no telemóvel (aviso "por sincronizar").
        { includeMetadataChanges: true },
        (snap) => {
          setPendingWrites(snap.metadata.hasPendingWrites)
          const map: Record<string, CollectionDoc> = {}
          snap.forEach((d) => {
            map[d.id] = {
              counts: (d.get('counts') as CollectionDoc['counts']) ?? {},
              status: d.get('status') ?? 'active',
              stats: (d.get('stats') as CollectionStats | undefined) ?? {},
            }
          })
          setCollections(map)
        },
        (err) => {
          reportError('Coleções', err)
          setCollections((c) => c ?? {})
        },
      ),
    [uid],
  )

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
      (err) => reportError('Saquetas', err),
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
      ).catch((err) => reportError('Coleção', err))
      updateDoc(doc(db, 'users', uid), { activeAlbumId: albumId }).catch((err) =>
        reportError('Perfil', err),
      )
    },
    [uid],
  )

  const setCount = useCallback(
    (n: string, value: number) => {
      if (!activeAlbumId) return
      const v = Math.max(0, Math.min(99, Math.round(value)))
      // Atualização otimista: o listener volta a confirmar com o valor do servidor/cache.
      setCollections((all) => {
        const c = all?.[activeAlbumId]
        return c && all
          ? { ...all, [activeAlbumId]: { ...c, counts: withCount(c.counts, n, v) } }
          : all
      })
      // FieldPath porque um número pode ter caracteres especiais (ex.: "P.1").
      updateDoc(
        doc(db, 'users', uid, 'collections', activeAlbumId),
        new FieldPath('counts', n),
        v > 0 ? v : deleteField(),
        'updatedAt',
        serverTimestamp(),
      ).catch((err) => reportError('Não foi possível guardar', err))
    },
    [uid, activeAlbumId],
  )

  const counts = activeAlbumId ? collections?.[activeAlbumId]?.counts : undefined
  const activeAlbum = album && album.id === activeAlbumId ? album.data : null

  // Coleções de antes do contador de saquetas (conquistas): conta-as uma vez no servidor
  // (agregação: 1 leitura por cada 1000 saquetas) e guarda o total.
  const needsPackCount =
    !!activeAlbumId &&
    !!collections?.[activeAlbumId] &&
    collections[activeAlbumId].stats.packs === undefined
  useEffect(() => {
    if (!activeAlbumId || !needsPackCount || !navigator.onLine) return
    const collRef = doc(db, 'users', uid, 'collections', activeAlbumId)
    getCountFromServer(coll(collRef, 'packs'))
      .then((r) => setDoc(collRef, { stats: { packs: r.data().count } }, { merge: true }))
      .catch((err) => reportError('Contar saquetas', err))
  }, [uid, activeAlbumId, needsPackCount])
  // Logos das secções da caderneta ativa (documento à parte); sem eles mostra-se a cor.
  const logos = useAlbumLogos(activeAlbumId)

  const savePack = useCallback(
    (numbers: string[], summary: PackSummary): Pack | null => {
      if (!activeAlbumId || numbers.length === 0) return null
      const collRef = doc(db, 'users', uid, 'collections', activeAlbumId)
      const packRef = doc(coll(collRef, 'packs'))
      const createdAt = new Date()
      // Um só increment por número: dois iguais na mesma saqueta somam 2.
      const inc: Record<string, ReturnType<typeof increment>> = {}
      for (const [n, k] of tally(numbers)) inc[n] = increment(k)
      // Conquistas: conta a saqueta e guarda a de sorte (a primeira de cada; o id serve ao Desfazer).
      const stats: Record<string, unknown> = { packs: increment(1) }
      const had = activeAlbum ? (collections?.[activeAlbumId]?.stats ?? {}) : {}
      if (activeAlbum)
        for (const key of Object.keys(packLuck(numbers, activeAlbum, counts ?? {})) as (
          'perfect' | 'allDups' | 'rareFirst'
        )[])
          if (!had[key]) stats[key] = packRef.id
      const batch = writeBatch(db)
      // set com merge: as chaves do mapa são literais (um número como "P.1" não vira caminho).
      batch.set(collRef, { counts: inc, stats, updatedAt: serverTimestamp() }, { merge: true })
      batch.set(packRef, { numbers, ...summary, createdAt: Timestamp.fromDate(createdAt) })
      // Sem await: offline só resolve com rede, mas a cache local atualiza já.
      batch.commit().catch((err) => reportError('Não foi possível guardar a saqueta', err))
      return { id: packRef.id, numbers, ...summary, createdAt, pending: true }
    },
    [uid, activeAlbumId, activeAlbum, collections, counts],
  )

  const undoPack = useCallback(
    (pack: Pick<Pack, 'id' | 'numbers'>) => {
      if (!activeAlbumId) return
      const collRef = doc(db, 'users', uid, 'collections', activeAlbumId)
      const next: Record<string, number | ReturnType<typeof deleteField>> = {}
      for (const [n, v] of Object.entries(countsAfterUndo(pack.numbers, counts ?? {})))
        next[n] = v > 0 ? v : deleteField()
      // A conquista de sorte ganha por esta saqueta sai com ela.
      const stats: Record<string, unknown> = { packs: increment(-1) }
      const had = collections?.[activeAlbumId]?.stats ?? {}
      for (const key of ['perfect', 'allDups', 'rareFirst'] as const)
        if (had[key] === pack.id) stats[key] = deleteField()
      const batch = writeBatch(db)
      batch.set(collRef, { counts: next, stats, updatedAt: serverTimestamp() }, { merge: true })
      batch.delete(doc(collRef, 'packs', pack.id))
      batch.commit().catch((err) => reportError('Não foi possível desfazer a saqueta', err))
    },
    [uid, activeAlbumId, counts, collections],
  )

  const setCollectionStatus = useCallback(
    (albumId: string, status: CollectionDoc['status']) => {
      updateDoc(doc(db, 'users', uid, 'collections', albumId), {
        status,
        updatedAt: serverTimestamp(),
      }).catch((err) => reportError('Coleção', err))
    },
    [uid],
  )

  const profile = useMemo<Profile>(() => {
    const avatar = isDataImage(profileDoc.avatar) ? profileDoc.avatar : null
    const accountPhoto = profileDoc.photoURL === undefined ? user?.photoURL : profileDoc.photoURL
    return {
      displayName: (
        profileDoc.displayName ||
        user?.displayName ||
        user?.email?.split('@')[0] ||
        'Colecionador'
      ).slice(0, 100),
      avatar,
      photo: avatar ?? accountPhoto ?? null,
      whatsapp: typeof profileDoc.whatsapp === 'string' ? profileDoc.whatsapp : null,
    }
  }, [profileDoc, user])

  const saveProfile = useCallback(
    ({ displayName, photo }: { displayName: string; photo: string | null }) => {
      const name = displayName.trim().slice(0, 40)
      const avatar = photo && isDataImage(photo) ? photo : null
      // A foto da conta Google fica guardada em photoURL; "sem foto" apaga as duas.
      const photoURL = photo === null ? null : (user?.photoURL ?? null)
      // Sem await: offline só resolve com rede, mas a cache (e o ecrã) atualizam já.
      setDoc(doc(db, 'users', uid), { displayName: name, avatar, photoURL }, { merge: true }).catch(
        (err) => reportError('Não foi possível guardar o perfil', err),
      )
      // O nome também vai para a conta (aparece nos emails do Firebase). A foto não: o Auth só
      // aceita URLs curtos.
      if (user && name && user.displayName !== name)
        updateProfile(user, { displayName: name }).catch((err) => reportError('Perfil', err))
    },
    [uid, user],
  )

  const saveWhatsapp = useCallback(
    async (digits: string | null) => {
      await setDoc(
        doc(db, 'users', uid),
        digits
          ? { whatsapp: digits, whatsappAdultAt: serverTimestamp() }
          : { whatsapp: null, whatsappAdultAt: deleteField() },
        { merge: true },
      )
    },
    [uid],
  )

  const value = useMemo<UserDataState>(() => {
    const albumNow = album && album.id === activeAlbumId ? album : null
    return {
      profile,
      saveProfile,
      saveWhatsapp,
      loading: !profileLoaded || !collections || (!!activeAlbumId && !albumNow),
      activeAlbumId,
      tradingEnabled,
      album: albumNow?.data ? { ...albumNow.data, logos: logos ?? {} } : null,
      collection: (activeAlbumId && collections?.[activeAlbumId]) || null,
      collections: collections ?? {},
      setCollectionStatus,
      startAlbum,
      setCount,
      recentPacks: packs && packs.id === activeAlbumId ? packs.list : [],
      savePack,
      undoPack,
    }
  }, [
    profile,
    saveProfile,
    saveWhatsapp,
    profileLoaded,
    activeAlbumId,
    tradingEnabled,
    album,
    logos,
    collections,
    packs,
    setCollectionStatus,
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
