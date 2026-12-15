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
  type DocumentData,
} from 'firebase/firestore'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useAuth } from '../auth/context'
import { db } from '../lib/firebase'
import {
  countsAfterTrade,
  listingId,
  listingLists,
  listsKey,
  mySide,
  needsMe,
  type Listing,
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
  useEffect(
    () =>
      onSnapshot(
        query(
          collection(db, 'trades'),
          where('participants', 'array-contains', uid),
          orderBy('updatedAt', 'desc'),
          limit(TRADES_LIMIT),
        ),
        (snap) => {
          setTrades(snap.docs.map((d) => toTrade(d.id, d.data({ serverTimestamps: 'estimate' }))))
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
      await setDoc(doc(collection(db, 'trades')), {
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
    },
    [album, uid, displayName],
  )

  const respond = useCallback(async (t: Trade, accept: boolean) => {
    await updateDoc(doc(db, 'trades', t.id), {
      status: accept ? 'accepted' : 'rejected',
      updatedAt: serverTimestamp(),
    })
  }, [])

  const shareContact = useCallback(
    async (t: Trade, share: boolean) => {
      if (share && !whatsapp) throw new Error('Sem WhatsApp no perfil')
      await updateDoc(doc(db, 'trades', t.id), {
        [`contacts.${uid}`]: share ? whatsapp : deleteField(),
        updatedAt: serverTimestamp(),
      })
    },
    [uid, whatsapp],
  )

  // O meu WhatsApp só fica nas trocas combinadas, e sempre o do Perfil: se o mudei, acerta-o; se o
  // apaguei, ou a troca já acabou (concluída ou cancelada), tira-o (sem mexer na data).
  useEffect(() => {
    if (!trades) return
    for (const t of trades) {
      const shared = t.contacts[uid]
      if (!shared) continue
      const open = t.status === 'accepted'
      if (open && shared === whatsapp) continue
      updateDoc(
        doc(db, 'trades', t.id),
        open && whatsapp
          ? { [`contacts.${uid}`]: whatsapp, updatedAt: serverTimestamp() }
          : { [`contacts.${uid}`]: deleteField() },
      ).catch((err) => reportError('Contacto', err))
    }
  }, [trades, uid, whatsapp])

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
    const list = trades ?? []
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
      shareContact,
    }
  }, [
    trades,
    tradesError,
    uid,
    setTradingEnabled,
    listings,
    loadListings,
    propose,
    respond,
    cancel,
    confirmReceived,
    shareContact,
  ])

  return <TradesContext.Provider value={value}>{children}</TradesContext.Provider>
}
