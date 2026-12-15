// Fase 4: trocas entre convidados. Funções puras (sem Firebase), testadas em trades.test.ts.
// Modelo no Firestore (docs/PLANO_DESENVOLVIMENTO.md §4.3):
//   tradeListings/{albumId}_{uid}  anúncio de cada convidado: repetidos (haves) e o que já tem (owned)
//   trades/{id}                    proposta entre dois convidados; cada um só mexe na sua caderneta
import { cmpN, isSpecial, typeMap, type Album, type Counts, type Sticker } from './album'

/** Máximo de cromos de cada lado numa proposta (as regras aceitam até 100). */
export const MAX_PER_SIDE = 50

/** Anúncio público de um convidado para uma caderneta. */
export interface Listing {
  uid: string
  albumId: string
  displayName: string
  photoURL: string | null
  /** Números com repetidos (contagem ≥ 2). */
  haves: string[]
  /** Números que já tem colados (contagem ≥ 1). O que falta = catálogo − owned. */
  owned: string[]
  updatedAt: Date | null
}

export type TradeStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled' | 'completed'

export interface Trade {
  id: string
  albumId: string
  albumName: string
  fromUid: string
  toUid: string
  fromName: string
  toName: string
  /** Do ponto de vista de quem propõe: dá `give`, recebe `get`. */
  give: string[]
  get: string[]
  status: TradeStatus
  /** Quem já confirmou "Recebi os cromos" (e já atualizou a sua caderneta). */
  received: Record<string, boolean>
  /** WhatsApp que cada um partilhou nesta troca (por uid), depois de aceite. */
  contacts: Record<string, string>
  createdAt: Date | null
  updatedAt: Date | null
}

/** Id do anúncio: um por convidado e caderneta. */
export const listingId = (albumId: string, uid: string) => `${albumId}_${uid}`

/** Listas do anúncio a partir das contagens (ordenadas, para comparar sem escritas inúteis). */
export function listingLists(counts: Counts) {
  const haves: string[] = []
  const owned: string[] = []
  for (const [n, c] of Object.entries(counts)) {
    if (c >= 1) owned.push(n)
    if (c >= 2) haves.push(n)
  }
  haves.sort(cmpN)
  owned.sort(cmpN)
  return { haves, owned }
}

export const listsKey = (l: { haves: string[]; owned: string[] }) =>
  `${l.haves.join(',')}|${l.owned.join(',')}`

// ---------------------------------------------------------------------------
// Sugestões
// ---------------------------------------------------------------------------

export interface Match {
  listing: Listing
  /** Cromos que o outro tem repetidos e me faltam (recebo). */
  canGet: Sticker[]
  /** Os meus repetidos que faltam ao outro (dou). */
  canGive: Sticker[]
  /** Proposta sugerida: k ↔ k, com k = min(canGet, canGive). Vazia se não houver troca perfeita. */
  suggestion: { get: string[]; give: string[] }
}

/** Cromo com a marca de "valioso" (raro ou de um tipo especial), para as trocas. */
export type TradeSticker = Sticker & { valuable: boolean }

/** Cromos da caderneta por número, já com a marca de valioso. */
export function tradeIndex(album: Album): Map<string, TradeSticker> {
  const types = typeMap(album)
  return new Map(
    album.stickers.map((s) => [s.n, { ...s, valuable: s.rarity > 0 || isSpecial(types, s) }]),
  )
}

/** Os mais valiosos primeiro (muito raros, raros, especiais), depois pela ordem da caderneta. */
function byValue(index: Map<string, TradeSticker>) {
  const v = (s: Sticker) => Number(index.get(s.n)?.valuable ?? false)
  return (a: Sticker, b: Sticker) => b.rarity - a.rarity || v(b) - v(a) || cmpN(a.n, b.n)
}

/** Cruza os meus repetidos e faltas com o anúncio de outro convidado. */
export function matchWith(album: Album, myCounts: Counts, listing: Listing): Match {
  const theirHaves = new Set(listing.haves)
  const theirOwned = new Set(listing.owned)
  const canGet: Sticker[] = []
  const canGive: Sticker[] = []
  for (const s of album.stickers) {
    const mine = myCounts[s.n] ?? 0
    if (mine === 0 && theirHaves.has(s.n)) canGet.push(s)
    if (mine >= 2 && !theirOwned.has(s.n)) canGive.push(s)
  }
  const order = byValue(tradeIndex(album))
  canGet.sort(order)
  canGive.sort(order)
  const k = Math.min(canGet.length, canGive.length, MAX_PER_SIDE)
  return {
    listing,
    canGet,
    canGive,
    suggestion: {
      get: canGet.slice(0, k).map((s) => s.n),
      give: canGive.slice(0, k).map((s) => s.n),
    },
  }
}

/**
 * Sugestões para mim: trocas perfeitas primeiro (as duas pessoas ganham, mais cromos primeiro),
 * depois quem só tem cromos para me dar ou só quer os meus. Quem não tem nada útil fica de fora.
 */
export function suggestions(album: Album, myCounts: Counts, listings: Listing[], myUid: string) {
  const all = listings
    .filter((l) => l.uid !== myUid && l.albumId === album.id)
    .map((l) => matchWith(album, myCounts, l))
    .filter((m) => m.canGet.length > 0 || m.canGive.length > 0)
  const perfect = all
    .filter((m) => m.suggestion.get.length > 0)
    .sort(
      (a, b) =>
        b.suggestion.get.length - a.suggestion.get.length ||
        b.canGet.length - a.canGet.length ||
        a.listing.displayName.localeCompare(b.listing.displayName, 'pt'),
    )
  const others = all
    .filter((m) => m.suggestion.get.length === 0)
    .sort(
      (a, b) =>
        b.canGet.length - a.canGet.length ||
        b.canGive.length - a.canGive.length ||
        a.listing.displayName.localeCompare(b.listing.displayName, 'pt'),
    )
  return { perfect, others }
}

/** Frase simples de equilíbrio, contando especiais (raros, emblemas, séries…) de cada lado. */
export function balanceText(album: Album, get: string[], give: string[]) {
  const byN = tradeIndex(album)
  const sp = (list: string[]) => list.filter((n) => byN.get(n)?.valuable).length
  const a = sp(get)
  const b = sp(give)
  if (get.length !== give.length)
    return get.length > give.length
      ? `Recebes mais ${get.length - give.length} do que dás`
      : `Dás mais ${give.length - get.length} do que recebes`
  if (a === b)
    return a === 0
      ? 'Equilibrada: o mesmo número de cada lado'
      : `Equilibrada: ${a} especia${a === 1 ? 'l' : 'is'} de cada lado`
  return a > b
    ? `Recebes mais especiais (${a} contra ${b})`
    : `Dás mais especiais (${b} contra ${a})`
}

// ---------------------------------------------------------------------------
// Propostas: o meu lado de uma troca
// ---------------------------------------------------------------------------

export interface MySide {
  /** Fui eu que propus. */
  mine: boolean
  otherUid: string
  otherName: string
  /** Cromos que recebo. */
  receive: string[]
  /** Cromos que dou. */
  give: string[]
  iReceived: boolean
  otherReceived: boolean
  /** O WhatsApp que partilhei nesta troca, e o do outro (se partilhou). */
  myContact: string | null
  otherContact: string | null
}

export function mySide(t: Trade, uid: string): MySide {
  const mine = t.fromUid === uid
  const otherUid = mine ? t.toUid : t.fromUid
  return {
    mine,
    otherUid,
    otherName: mine ? t.toName : t.fromName,
    receive: mine ? t.get : t.give,
    give: mine ? t.give : t.get,
    iReceived: !!t.received[uid],
    otherReceived: !!t.received[otherUid],
    myContact: t.contacts[uid] ?? null,
    otherContact: t.contacts[otherUid] ?? null,
  }
}

export type TradeGroup = 'respond' | 'meet' | 'sent' | 'done'

/** Em que grupo do separador Propostas aparece ("o que tenho de fazer"). */
export function tradeGroup(t: Trade, uid: string): TradeGroup {
  if (t.status === 'pending') return t.toUid === uid ? 'respond' : 'sent'
  if (t.status === 'accepted') return 'meet'
  return 'done'
}

/** Propostas que precisam de mim: responder, ou confirmar que recebi. */
export function needsMe(t: Trade, uid: string) {
  const g = tradeGroup(t, uid)
  return g === 'respond' || (g === 'meet' && !t.received[uid])
}

/**
 * Contagens depois de confirmar "Recebi os cromos": +1 em cada cromo recebido, −1 em cada cromo dado
 * (nunca abaixo de 0). Devolve só os números que mudam.
 */
export function countsAfterTrade(counts: Counts, receive: string[], give: string[]): Counts {
  const next: Counts = {}
  const get = (n: string) => next[n] ?? counts[n] ?? 0
  for (const n of receive) next[n] = get(n) + 1
  for (const n of give) next[n] = Math.max(0, get(n) - 1)
  return next
}

/** Cromos que já não tenho repetidos (dar deixava-me sem o cromo colado). */
export function noLongerDup(counts: Counts, give: string[]) {
  return give.filter((n) => (counts[n] ?? 0) < 2)
}

/** Já existe uma proposta em aberto com esta pessoa nesta caderneta? */
export function openTradeWith(trades: Trade[], albumId: string, otherUid: string) {
  return (
    trades.find(
      (t) =>
        t.albumId === albumId &&
        (t.status === 'pending' || t.status === 'accepted') &&
        (t.fromUid === otherUid || t.toUid === otherUid),
    ) ?? null
  )
}

export function shortName(name: string) {
  const parts = name.trim().split(/\s+/)
  if (parts.length < 2) return parts[0] || 'Convidado'
  return `${parts[0]} ${parts[parts.length - 1][0]}.`
}

/**
 * Iniciais para o avatar: primeira letra do primeiro e do último nome ("Hugo Gonçalves" → "HG").
 * Se só houver um email, usa a parte antes do @ ("ana.silva@x.pt" → "AS", "hugfil@x.pt" → "H").
 */
export function initials(name: string) {
  const base = name.includes('@') ? name.split('@')[0] : name
  const parts = base.split(/[\s._+-]+/).filter(Boolean)
  const picked = parts.length > 1 ? [parts[0], parts[parts.length - 1]] : parts
  return (
    picked
      .map((p) => [...p][0])
      .join('')
      .toUpperCase() || '?'
  )
}

/** "há 2 h", "ontem"… (sem bibliotecas). */
export function timeAgo(d: Date | null, now = new Date()) {
  if (!d) return 'agora'
  const s = Math.max(0, (now.getTime() - d.getTime()) / 1000)
  if (s < 60) return 'agora'
  if (s < 3600) return `há ${Math.floor(s / 60)} min`
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`
  const days = Math.floor(s / 86400)
  return days === 1 ? 'ontem' : days < 30 ? `há ${days} dias` : d.toLocaleDateString('pt-PT')
}

// ---------------------------------------------------------------------------
// Contra abusos: bloquear e não repetir propostas recusadas
// ---------------------------------------------------------------------------

/** blocks/{quemBloqueia}_{bloqueado}: enquanto existir, os dois não trocam nem se veem. */
export interface Block {
  blocker: string
  blocked: string
  /** Nome de quem foi bloqueado, para a lista no Perfil. */
  blockedName: string
  createdAt: Date | null
}

export const blockId = (blocker: string, blocked: string) => `${blocker}_${blocked}`

/** As pessoas com quem não troco: as que bloqueei e as que me bloquearam. */
export function hiddenUids(blocks: Block[], uid: string) {
  return new Set(blocks.map((b) => (b.blocker === uid ? b.blocked : b.blocker)))
}

/** Cromos de uma proposta recusada (do ponto de vista de quem propôs). */
export interface RejectedTrade {
  give: string[]
  get: string[]
}

/** tradeRejections/{albumId}_{de}_{para}: as últimas propostas que "para" recusou a "de". */
export const rejectionId = (albumId: string, fromUid: string, toUid: string) =>
  `${albumId}_${fromUid}_${toUid}`

/** Quantas recusas se guardam por pessoa e caderneta (as regras verificam estas). */
export const MAX_REJECTED = 20

const sameSet = (a: string[], b: string[]) => {
  const s = new Set(a)
  return a.length === b.length && s.size === new Set(b).size && b.every((n) => s.has(n))
}

/** Esta proposta é igual (os mesmos cromos dados e recebidos, por qualquer ordem) a uma recusada? */
export function wasRejected(rejected: RejectedTrade[], give: string[], get: string[]) {
  return rejected.some((r) => sameSet(r.give, give) && sameSet(r.get, get))
}

/** A lista depois de mais uma recusa: junta no fim e deixa só as últimas MAX_REJECTED. */
export function addRejected(rejected: RejectedTrade[], t: RejectedTrade) {
  return [...rejected, { give: t.give, get: t.get }].slice(-MAX_REJECTED)
}
