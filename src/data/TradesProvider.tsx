import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useAuth } from '../auth/context'
import { db } from '../lib/firebase'
import {
  addRejected,
  blockId,
  countsAfterTrade,
  hiddenUids,
  listingId,
  listingLists,
  listsKey,
  mySide,
  needsMe,
  rejectionId,
  type Block,
  type Listing,
  type RejectedTrade,
  type Trade,
} from '../lib/trades'
import { useUserData } from './context'
import { TradesContext, type ListingsState, type TradesState } from './tradesContext'
import { reportError } from '../lib/status'

/** Propostas que se seguem em tempo real (as mais recentes; as antigas concluídas saem da lista). */
const TRADES_LIMIT = 40
/** Máximo de anúncios lidos por caderneta (cada um custa 1 leitura). */
const LISTINGS_LIMIT = 100
/** Espera antes de publicar o anúncio, para juntar várias alterações seguidas numa só escrita. */
const SYNC_DELAY = 3000

/** Último anúncio publicado neste telemóvel, para não escrever o mesmo outra vez. */
const syncedKey = (uid: string, albumId: string) => `cfc:listing:${uid}:${albumId}`

/** WhatsApp que já gravei numa troca, neste aparelho. */
const waKey = (uid: string, tradeId: string) => `cfc:wa:${uid}:${tradeId}`
/** Marca de "já apagado" nessa chave. */
const NONE = '-'

const toDate = (v: unknown) => (v instanceof Timestamp ? v.toDate() : null)

function toTrade(id: string, d: DocumentData): Trade {
  return {
    id,
    albumId: d.albumId ?? '',
    albumName: d.albumName ?? '',
    fromUid: d.fromUid ?? '',
    toUid: d.toUid ?? '',
    fromName: d.fromName ?? 'Convidado',
    toName: d.toName ?? 'Convidado',
    give: d.give ?? [],
    get: d.get ?? [],
    status: d.status ?? 'pending',
    received: d.received ?? {},
    contacts: d.contacts ?? {},
    createdAt: toDate(d.createdAt),
    updatedAt: toDate(d.updatedAt),
  }
}

function toListing(d: DocumentData): Listing {
  return {
    uid: d.uid,
    albumId: d.albumId,
    displayName: d.displayName || 'Convidado',
    photoURL: d.photoURL ?? null,
    haves: d.haves ?? [],
    owned: d.owned ?? [],
    updatedAt: toDate(d.updatedAt),
  }
}

/**
 * Trocas entre convidados (Fase 4), sem Cloud Functions:
 * - publica o meu anúncio (repetidos e colados) de cada caderneta em curso, se eu quiser aparecer;
 * - segue em tempo real as minhas propostas;
 * - cada pessoa só altera a sua própria caderneta, ao confirmar "Recebi os cromos".
 */
export function TradesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const uid = user!.uid
  // Nome e foto do perfil editado na app (senão os da conta).
  const { tradingEnabled, collections, album, profile } = useUserData()
  const displayName = profile.displayName
  const photoURL = profile.photo
  const whatsapp = profile.whatsapp

  // --- Propostas em tempo real --------------------------------------------
  const [trades, setTrades] = useState<Trade[] | null>(null)
  const [tradesError, setTradesError] = useState(false)
  const [pendingIds, setPendingIds] = useState('')
  useEffect(
    () =>
      onSnapshot(
        query(
          collection(db, 'trades'),
          where('participants', 'array-contains', uid),
          orderBy('updatedAt', 'desc'),
          limit(TRADES_LIMIT),
        ),
        // Também avisa quando o servidor confirma as minhas escritas (para os contactos).
        { includeMetadataChanges: true },
        (snap) => {
          setTrades(snap.docs.map((d) => toTrade(d.id, d.data({ serverTimestamps: 'estimate' }))))
          // Propostas com alterações minhas ainda por confirmar no servidor (ex.: acabei de aceitar).
          setPendingIds(
            snap.docs
              .filter((d) => d.metadata.hasPendingWrites)
              .map((d) => d.id)
              .join(','),
          )
          setTradesError(false)
        },
        (err) => {
          reportError('Propostas', err)
          setTradesError(true)
          setTrades((t) => t ?? [])
        },
      ),
    [uid],
  )

  // --- O meu anúncio, sincronizado com as minhas coleções ------------------
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    if (timer.current) clearTimeout(timer.current)
    if (!tradingEnabled) return
    timer.current = setTimeout(() => {
      for (const [albumId, c] of Object.entries(collections)) {
        const key = syncedKey(uid, albumId)
        const ref = doc(db, 'tradeListings', listingId(albumId, uid))
        if (c.status === 'closed') {
          // Caderneta fechada: deixa de aparecer nas sugestões.
          if (localStorage.getItem(key) !== null) {
            deleteDoc(ref)
              .then(() => localStorage.removeItem(key))
              .catch((err) => reportError('Anúncio', err))
          }
          continue
        }
        const lists = listingLists(c.counts)
        const k = `${displayName}|${photoURL}|${listsKey(lists)}`
        if (localStorage.getItem(key) === k) continue
        setDoc(ref, { uid, albumId, displayName, photoURL, ...lists, updatedAt: serverTimestamp() })
          .then(() => localStorage.setItem(key, k))
          .catch((err) => reportError('Anúncio', err))
      }
    }, SYNC_DELAY)
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [tradingEnabled, collections, uid, displayName, photoURL])

  const setTradingEnabled = useCallback(
    async (on: boolean) => {
      // Recomeça do zero: ao ligar publica tudo; ao desligar apaga os anúncios de todas as cadernetas.
      for (const albumId of Object.keys(collections))
        localStorage.removeItem(syncedKey(uid, albumId))
      await updateDoc(doc(db, 'users', uid), { tradingEnabled: on })
      if (!on)
        await Promise.all(
          Object.keys(collections).map((albumId) =>
            deleteDoc(doc(db, 'tradeListings', listingId(albumId, uid))),
          ),
        )
    },
    [uid, collections],
  )

  // --- Anúncios dos outros (lidos a pedido) ---------------------------------
  const [listings, setListingsState] = useState<ListingsState | null>(null)
  const listingsRef = useRef<ListingsState | null>(null)
  const loadListings = useCallback((albumId: string, fresh = false) => {
    const setListings = (l: ListingsState) => {
      listingsRef.current = l
      setListingsState(l)
    }
    const cur = listingsRef.current
    // Já carregados (ou a carregar) nesta sessão: só volta a ler com "Atualizar".
    if (!fresh && cur && cur.albumId === albumId && !cur.error) return
    setListings({ albumId, listings: null, error: false, loadedAt: null })
    getDocs(
      query(
        collection(db, 'tradeListings'),
        where('albumId', '==', albumId),
        limit(LISTINGS_LIMIT),
      ),
    )
      .then((snap) =>
        setListings({
          albumId,
          listings: snap.docs.map((d) => toListing(d.data())),
          error: false,
          loadedAt: new Date(),
        }),
      )
      .catch((err) => {
        reportError('Anúncios', err)
        setListings({ albumId, listings: null, error: true, loadedAt: null })
      })
  }, [])

  // --- Ações -----------------------------------------------------------------
  const propose = useCallback(
    async (to: Listing, get: string[], give: string[]) => {
      if (!album || album.id !== to.albumId) throw new Error('Caderneta diferente')
      const ref = doc(collection(db, 'trades'))
      const batch = writeBatch(db)
      batch.set(ref, {
        albumId: album.id,
        albumName: album.name.slice(0, 100),
        fromUid: uid,
        toUid: to.uid,
        fromName: displayName,
        toName: to.displayName.slice(0, 100),
        participants: [uid, to.uid],
        give,
        get,
        status: 'pending',
        received: {},
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
      // O meu WhatsApp vai já com a proposta: quem a aceitar vê-o logo (as regras só lho mostram
      // depois de aceite).
      if (whatsapp) {
        batch.set(doc(db, 'trades', ref.id, 'contacts', uid), { whatsapp })
        localStorage.setItem(waKey(uid, ref.id), whatsapp)
      }
      await batch.commit()
    },
    [album, uid, displayName, whatsapp],
  )

  const respond = useCallback(async (t: Trade, accept: boolean) => {
    const tradeRef = doc(db, 'trades', t.id)
    if (accept) {
      await updateDoc(tradeRef, { status: 'accepted', updatedAt: serverTimestamp() })
      return
    }
    // Recusar: na mesma escrita, a proposta entra na lista das recusadas, para quem a fez não a
    // poder repetir igual (as regras confirmam que é a mesma). Transação: precisa da lista atual.
    const rejRef = doc(db, 'tradeRejections', rejectionId(t.albumId, t.fromUid, t.toUid))
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(rejRef)
      const prev = (snap.exists() ? snap.get('rejected') : null) as RejectedTrade[] | null
      tx.update(tradeRef, { status: 'rejected', updatedAt: serverTimestamp() })
      tx.set(rejRef, {
        albumId: t.albumId,
        fromUid: t.fromUid,
        toUid: t.toUid,
        tradeId: t.id,
        rejected: addRejected(prev ?? [], t),
      })
    })
  }, [])

  // --- Bloqueios (os que fiz e os que me fizeram), em tempo real ----------------
  const [blocksBy, setBlocksBy] = useState<Block[]>([])
  const [blocksOn, setBlocksOn] = useState<Block[]>([])
  useEffect(() => {
    const toBlock = (d: DocumentData): Block => ({
      blocker: d.blocker,
      blocked: d.blocked,
      blockedName: d.blockedName || 'Convidado',
      createdAt: toDate(d.createdAt),
    })
    const follow = (field: 'blocker' | 'blocked', set: (b: Block[]) => void) =>
      onSnapshot(
        query(collection(db, 'blocks'), where(field, '==', uid)),
        (snap) => set(snap.docs.map((d) => toBlock(d.data({ serverTimestamps: 'estimate' })))),
        (err) => reportError('Bloqueios', err),
      )
    const a = follow('blocker', setBlocksBy)
    const b = follow('blocked', setBlocksOn)
    return () => {
      a()
      b()
    }
  }, [uid])

  const block = useCallback(
    async (other: string, name: string) => {
      const batch = writeBatch(db)
      batch.set(doc(db, 'blocks', blockId(uid, other)), {
        blocker: uid,
        blocked: other,
        blockedName: name.slice(0, 100),
        createdAt: serverTimestamp(),
      })
      // As propostas pendentes entre os dois acabam: as dele recusadas, as minhas canceladas. As
      // trocas já combinadas continuam (podem cancelar-se em Propostas).
      for (const t of trades ?? []) {
        if (t.status !== 'pending') continue
        if (t.fromUid === other && t.toUid === uid)
          batch.update(doc(db, 'trades', t.id), {
            status: 'rejected',
            updatedAt: serverTimestamp(),
          })
        else if (t.fromUid === uid && t.toUid === other)
          batch.update(doc(db, 'trades', t.id), {
            status: 'cancelled',
            updatedAt: serverTimestamp(),
          })
      }
      await batch.commit()
    },
    [uid, trades],
  )

  const unblock = useCallback(
    async (other: string) => {
      await deleteDoc(doc(db, 'blocks', blockId(uid, other)))
    },
    [uid],
  )

  // Com o WhatsApp ligado no Perfil, ele fica sozinho em trades/{id}/contacts/{uid} de cada troca
  // pendente ou combinada (o outro só o lê depois de aceite) e é sempre o do Perfil: se o mudei,
  // acerta-o; se o apaguei, ou a troca acabou (recusada, cancelada ou concluída), apaga-o. O que já
  // escrevi (ou apaguei) fica em localStorage, para não repetir escritas a cada abertura.
  useEffect(() => {
    if (!trades) return
    for (const t of trades) {
      const key = waKey(uid, t.id)
      const written = localStorage.getItem(key)
      const open = t.status === 'accepted' || (t.status === 'pending' && t.fromUid === uid)
      const ref = doc(db, 'trades', t.id, 'contacts', uid)
      if (open && whatsapp && written !== whatsapp)
        setDoc(ref, { whatsapp })
          .then(() => localStorage.setItem(key, whatsapp))
          .catch((err) => reportError('Contacto', err))
      else if ((!open || !whatsapp) && written !== NONE)
        // Apaga mesmo sem registo aqui (pode ter sido gravado noutro aparelho); depois marca.
        deleteDoc(ref)
          .then(() => localStorage.setItem(key, NONE))
          .catch((err) => reportError('Contacto', err))
      // Versão anterior: o número ia num mapa dentro da proposta. Tira-o (sem mexer na data).
      if (t.contacts[uid])
        updateDoc(doc(db, 'trades', t.id), { [`contacts.${uid}`]: deleteField() }).catch((err) =>
          reportError('Contacto', err),
        )
    }
  }, [trades, uid, whatsapp])

  // WhatsApp do outro nas trocas combinadas (em tempo real, só enquanto estão combinadas). Só
  // depois de o servidor confirmar a aceitação: antes disso as regras ainda recusam a leitura.
  const acceptedIds = useMemo(
    () =>
      (trades ?? [])
        .filter((t) => t.status === 'accepted' && !pendingIds.split(',').includes(t.id))
        .map((t) => t.id)
        .sort()
        .join(','),
    [trades, pendingIds],
  )
  const [contacts, setContacts] = useState<Record<string, Record<string, string>>>({})
  useEffect(() => {
    if (!acceptedIds) return
    const unsubs = acceptedIds.split(',').map((id) =>
      onSnapshot(
        collection(db, 'trades', id, 'contacts'),
        (snap) =>
          setContacts((c) => ({
            ...c,
            [id]: Object.fromEntries(
              snap.docs
                .filter((d) => typeof d.get('whatsapp') === 'string')
                .map((d) => [d.id, d.get('whatsapp') as string]),
            ),
          })),
        (err) => reportError('Contactos', err),
      ),
    )
    return () => unsubs.forEach((u) => u())
  }, [acceptedIds])

  const cancel = useCallback(async (t: Trade) => {
    await updateDoc(doc(db, 'trades', t.id), { status: 'cancelled', updatedAt: serverTimestamp() })
  }, [])

  const confirmReceived = useCallback(
    async (t: Trade) => {
      const tradeRef = doc(db, 'trades', t.id)
      const collRef = doc(db, 'users', uid, 'collections', t.albumId)
      // Transação: lê a proposta e a minha coleção no servidor e escreve as duas de uma vez.
      // Precisa de rede (falha offline em vez de ficar pendente).
      await runTransaction(db, async (tx) => {
        const tSnap = await tx.get(tradeRef)
        const cSnap = await tx.get(collRef)
        if (!tSnap.exists()) throw new Error('A proposta já não existe')
        const now = toTrade(tSnap.id, tSnap.data())
        if (now.status !== 'accepted') throw new Error('A proposta já não está combinada')
        if (now.received[uid]) return // já confirmado (ex.: noutro telemóvel)
        const side = mySide(now, uid)
        const counts = (cSnap.exists() ? cSnap.get('counts') : null) ?? {}
        const changes: Record<string, number | ReturnType<typeof deleteField>> = {}
        for (const [n, v] of Object.entries(countsAfterTrade(counts, side.receive, side.give)))
          changes[n] = v > 0 ? v : deleteField()
        tx.set(collRef, { counts: changes, updatedAt: serverTimestamp() }, { merge: true })
        tx.update(tradeRef, {
          [`received.${uid}`]: true,
          status: side.otherReceived ? 'completed' : 'accepted',
          updatedAt: serverTimestamp(),
        })
      })
    },
    [uid],
  )

  const value = useMemo<TradesState>(() => {
    // Junta à proposta os contactos lidos à parte (e os do mapa antigo, se ainda lá estiverem).
    const list = (trades ?? []).map((t) =>
      contacts[t.id] ? { ...t, contacts: { ...t.contacts, ...contacts[t.id] } } : t,
    )
    const blocks = [...blocksBy, ...blocksOn]
    return {
      trades: list,
      tradesLoading: trades === null,
      tradesError,
      needsMeCount: list.filter((t) => needsMe(t, uid)).length,
      setTradingEnabled,
      listings,
      loadListings,
      propose,
      respond,
      cancel,
      confirmReceived,
      blocks,
      hidden: hiddenUids(blocks, uid),
      block,
      unblock,
    }
  }, [
    trades,
    contacts,
    tradesError,
    uid,
    setTradingEnabled,
    listings,
    loadListings,
    propose,
    respond,
    cancel,
    confirmReceived,
    blocksBy,
    blocksOn,
    block,
    unblock,
  ])

  return <TradesContext.Provider value={value}>{children}</TradesContext.Provider>
}
