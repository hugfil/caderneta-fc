import { readFileSync } from 'node:fs'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

const ADMIN = { uid: 'hugo', email: 'hugo@example.com' }
const GUEST = { uid: 'amigo', email: 'amigo@example.com' }
const STRANGER = { uid: 'estranho', email: 'estranho@example.com' }
const OTHER = { uid: 'outro', email: 'outro@example.com' }

let env: RulesTestEnvironment

const album = (status: string, name = 'Liga 26/27') => ({
  name,
  status,
  sections: [{ id: 'SLB', name: 'SL Benfica', color: '#e30613', range: [1, 2] }],
  types: [{ id: 'jogador', name: 'Jogador', place: 'club', special: false }],
  categories: [],
  stickers: [{ n: '1', name: 'A', pos: '', section: 'SLB', type: 'jogador', rarity: 0 }],
})

function as(user: { uid: string; email: string }, emailVerified = true) {
  return env
    .authenticatedContext(user.uid, { email: user.email, email_verified: emailVerified })
    .firestore()
}

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-caderneta-fc',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
})

afterAll(async () => {
  await env.cleanup()
})

beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'config/access'), {
      allowedEmails: [GUEST.email, OTHER.email],
      admins: ['Hugo@Example.com'.toLowerCase()],
    })
    await setDoc(doc(db, 'albums/liga-26-27'), album('published'))
    await setDoc(doc(db, 'albums/velha'), album('archived', 'Liga 25/26'))
    await setDoc(doc(db, 'albums/rascunho'), album('draft', 'Mundial'))
  })
})

describe('sem login', () => {
  it('não lê nada', async () => {
    const db = env.unauthenticatedContext().firestore()
    await assertFails(getDoc(doc(db, 'albums/liga-26-27')))
    await assertFails(getDoc(doc(db, 'config/access')))
  })
})

describe('utilizador autenticado mas não convidado', () => {
  it('não lê cadernetas nem cria perfil', async () => {
    const db = as(STRANGER)
    await assertFails(getDoc(doc(db, 'albums/liga-26-27')))
    await assertFails(getDoc(doc(db, `users/${STRANGER.uid}`)))
    await assertFails(setDoc(doc(db, `users/${STRANGER.uid}`), { displayName: 'X' }))
  })
})

describe('convidado', () => {
  it('lê cadernetas mas não as edita', async () => {
    const db = as(GUEST)
    await assertSucceeds(getDoc(doc(db, 'albums/liga-26-27')))
    await assertFails(setDoc(doc(db, 'albums/nova'), album('draft', 'Nova')))
    await assertFails(updateDoc(doc(db, 'albums/liga-26-27'), { status: 'archived' }))
  })

  it('não vê rascunhos, mas vê arquivadas', async () => {
    const db = as(GUEST)
    await assertFails(getDoc(doc(db, 'albums/rascunho')))
    await assertSucceeds(getDoc(doc(db, 'albums/velha')))
    await assertSucceeds(
      getDocs(query(collection(db, 'albums'), where('status', 'in', ['published', 'archived']))),
    )
    // Uma query sem filtro poderia devolver rascunhos: é recusada.
    await assertFails(getDocs(collection(db, 'albums')))
  })

  it('a coleção tem de ter counts como mapa', async () => {
    const ref = doc(as(GUEST), `users/${GUEST.uid}/collections/liga-26-27`)
    await assertSucceeds(setDoc(ref, { counts: { '1': 1 }, status: 'active' }))
    await assertSucceeds(updateDoc(ref, { 'counts.1': 3 }))
    await assertFails(setDoc(ref, { counts: [1, 2] }))
    await assertFails(setDoc(ref, { counts: {}, status: 'qualquer' }))
  })

  it('guarda e apaga saquetas, mas não as altera', async () => {
    const db = as(GUEST)
    const path = `users/${GUEST.uid}/collections/liga-26-27/packs/p1`
    const pack = { numbers: ['1', '2'], new: 2, dup: 0, special: 0, createdAt: new Date() }
    await assertSucceeds(setDoc(doc(db, path), pack))
    await assertSucceeds(getDoc(doc(db, path)))
    await assertFails(updateDoc(doc(db, path), { new: 3 }))
    await assertFails(setDoc(doc(db, `${path}x`), { ...pack, numbers: [] }))
    await assertFails(setDoc(doc(db, `${path}y`), { ...pack, extra: true }))
    await assertFails(getDoc(doc(as(ADMIN), path)))
    await assertSucceeds(deleteDoc(doc(db, path)))
  })

  it('não escreve noutras subcoleções do perfil', async () => {
    await assertFails(setDoc(doc(as(GUEST), `users/${GUEST.uid}/outra/x`), { a: 1 }))
  })

  it('lê e escreve só os seus dados', async () => {
    const db = as(GUEST)
    await assertSucceeds(setDoc(doc(db, `users/${GUEST.uid}`), { displayName: 'Amigo' }))
    await assertSucceeds(
      setDoc(doc(db, `users/${GUEST.uid}/collections/liga-26-27`), { counts: { '1': 2 } }),
    )
    await assertFails(getDoc(doc(db, `users/${ADMIN.uid}`)))
    await assertFails(setDoc(doc(db, `users/${ADMIN.uid}/collections/liga-26-27`), { counts: {} }))
  })

  it('edita o nome e a foto do perfil, com limites', async () => {
    const db = as(GUEST)
    const ref = doc(db, `users/${GUEST.uid}`)
    const avatar = 'data:image/webp;base64,' + 'A'.repeat(21000)
    await assertSucceeds(setDoc(ref, { displayName: 'Amigo', avatar }))
    await assertSucceeds(updateDoc(ref, { avatar: null }))
    await assertFails(updateDoc(ref, { avatar: 'data:image/webp;base64,' + 'A'.repeat(23000) }))
    await assertFails(updateDoc(ref, { avatar: 'https://exemplo.com/foto.png' }))
    await assertFails(updateDoc(ref, { displayName: 'x'.repeat(101) }))
  })

  it('lê os logos das cadernetas publicadas, mas não os grava', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'albums/liga-26-27/assets/logos'), { SLB: 'data:x' })
      await setDoc(doc(ctx.firestore(), 'albums/rascunho/assets/logos'), { SLB: 'data:x' })
    })
    const db = as(GUEST)
    await assertSucceeds(getDoc(doc(db, 'albums/liga-26-27/assets/logos')))
    await assertFails(getDoc(doc(db, 'albums/rascunho/assets/logos')))
    await assertFails(setDoc(doc(db, 'albums/liga-26-27/assets/logos'), { SLB: 'data:y' }))
  })

  it('não vê a lista de convidados', async () => {
    await assertFails(getDoc(doc(as(GUEST), 'config/access')))
  })

  it('com email não verificado fica de fora', async () => {
    await assertFails(getDoc(doc(as(GUEST, false), 'albums/liga-26-27')))
  })

  it('não escreve em coleções desconhecidas', async () => {
    await assertFails(setDoc(doc(as(GUEST), 'outra/x'), { a: 1 }))
  })
})

describe('admin', () => {
  it('gere convidados e cadernetas', async () => {
    const db = as(ADMIN)
    await assertSucceeds(getDoc(doc(db, 'config/access')))
    await assertSucceeds(
      setDoc(doc(db, 'config/access'), {
        allowedEmails: [GUEST.email, 'novo@example.com'],
        admins: [ADMIN.email],
      }),
    )
    await assertSucceeds(setDoc(doc(db, 'albums/nova'), album('draft', 'Nova')))
    await assertSucceeds(getDoc(doc(db, 'albums/rascunho')))
    await assertSucceeds(getDocs(collection(db, 'albums')))
    await assertSucceeds(updateDoc(doc(db, 'albums/liga-26-27'), { status: 'archived' }))
  })

  it('valida o documento da caderneta', async () => {
    const db = as(ADMIN)
    await assertFails(setDoc(doc(db, 'albums/x'), { name: 'Sem cromos', status: 'draft' }))
    await assertFails(setDoc(doc(db, 'albums/x'), album('qualquer')))
    await assertFails(setDoc(doc(db, 'albums/x'), album('draft', '')))
  })

  it('grava logos e a imagem da caderneta, com limites', async () => {
    const db = as(ADMIN)
    await assertSucceeds(setDoc(doc(db, 'albums/rascunho/assets/logos'), { SLB: 'data:x' }))
    await assertSucceeds(getDoc(doc(db, 'albums/rascunho/assets/logos')))
    await assertFails(setDoc(doc(db, 'albums/rascunho/assets/outro'), { a: 1 }))
    await assertSucceeds(deleteDoc(doc(db, 'albums/rascunho/assets/logos')))
    const icon = 'data:image/webp;base64,' + 'A'.repeat(16000)
    await assertSucceeds(setDoc(doc(db, 'albums/x'), { ...album('draft'), icon }))
    await assertFails(
      setDoc(doc(db, 'albums/x'), { ...album('draft'), icon: icon + 'A'.repeat(600) }),
    )
    await assertFails(setDoc(doc(db, 'albums/x'), { ...album('draft'), logos: {} }))
    // Tipos de cromo: basta um dos dois campos (tipos, ou categorias das cadernetas antigas).
    const { categories: _c, ...onlyTypes } = album('draft')
    await assertSucceeds(setDoc(doc(db, 'albums/x'), onlyTypes))
    const { types: _t, ...onlyCategories } = album('draft')
    await assertSucceeds(setDoc(doc(db, 'albums/x'), onlyCategories))
    const { types: _t2, categories: _c2, ...neither } = album('draft')
    await assertFails(setDoc(doc(db, 'albums/x'), neither))
    await assertFails(setDoc(doc(db, 'albums/x'), { ...album('draft'), types: 'x' }))
    await assertSucceeds(setDoc(doc(db, 'albums/x'), { ...album('draft'), badge: '26/27' }))
    await assertFails(setDoc(doc(db, 'albums/x'), { ...album('draft'), badge: '2026/27' }))
  })

  it('só elimina rascunhos', async () => {
    const db = as(ADMIN)
    await assertSucceeds(deleteDoc(doc(db, 'albums/rascunho')))
    await assertFails(deleteDoc(doc(db, 'albums/liga-26-27')))
  })

  it('email com maiúsculas no token também conta', async () => {
    const db = env
      .authenticatedContext(ADMIN.uid, { email: 'HUGO@example.com', email_verified: true })
      .firestore()
    await assertSucceeds(getDoc(doc(db, 'config/access')))
  })
})

// ---------------------------------------------------------------------------
// Trocas (Fase 4)
// ---------------------------------------------------------------------------

const listing = (u: { uid: string }, extra: Record<string, unknown> = {}) => ({
  uid: u.uid,
  albumId: 'liga-26-27',
  displayName: u.uid,
  photoURL: null,
  haves: ['1'],
  owned: ['1', '2'],
  updatedAt: serverTimestamp(),
  ...extra,
})

const newTrade = (extra: Record<string, unknown> = {}) => ({
  albumId: 'liga-26-27',
  albumName: 'Liga 26/27',
  fromUid: GUEST.uid,
  toUid: OTHER.uid,
  fromName: 'Amigo',
  toName: 'Outro',
  participants: [GUEST.uid, OTHER.uid],
  give: ['1'],
  get: ['3'],
  status: 'pending',
  received: {},
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
  ...extra,
})

/** Cria (sem regras) uma troca já num estado, para testar as transições. */
async function seedTrade(id: string, status: string, received: Record<string, boolean> = {}) {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), `trades/${id}`), {
      ...newTrade(),
      status,
      received,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
  })
}

const set = (u: typeof GUEST, id: string, data: Record<string, unknown>) =>
  updateDoc(doc(as(u), `trades/${id}`), { ...data, updatedAt: serverTimestamp() })

describe('anúncios de troca', () => {
  it('cada convidado publica só o seu, e todos os convidados leem', async () => {
    const db = as(GUEST)
    await assertSucceeds(setDoc(doc(db, 'tradeListings/liga-26-27_amigo'), listing(GUEST)))
    await assertFails(setDoc(doc(db, 'tradeListings/liga-26-27_outro'), listing(OTHER)))
    await assertFails(setDoc(doc(db, 'tradeListings/outra_amigo'), listing(GUEST)))
    await assertSucceeds(getDoc(doc(as(OTHER), 'tradeListings/liga-26-27_amigo')))
    await assertSucceeds(
      getDocs(query(collection(as(OTHER), 'tradeListings'), where('albumId', '==', 'liga-26-27'))),
    )
    await assertFails(getDoc(doc(as(STRANGER), 'tradeListings/liga-26-27_amigo')))
  })

  it('valida as listas e só o dono apaga', async () => {
    const db = as(GUEST)
    const ref = doc(db, 'tradeListings/liga-26-27_amigo')
    await assertFails(setDoc(ref, listing(GUEST, { haves: 'tudo' })))
    await assertFails(setDoc(ref, listing(GUEST, { extra: 1 })))
    await assertSucceeds(setDoc(ref, listing(GUEST)))
    await assertFails(deleteDoc(doc(as(OTHER), 'tradeListings/liga-26-27_amigo')))
    await assertSucceeds(deleteDoc(ref))
  })
})

describe('propostas de troca', () => {
  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore()
      await setDoc(doc(db, 'tradeListings/liga-26-27_outro'), {
        ...listing(OTHER),
        updatedAt: new Date(),
      })
    })
  })

  it('cria uma proposta só em nome próprio e para quem aparece nas sugestões', async () => {
    const db = as(GUEST)
    await assertSucceeds(setDoc(doc(db, 'trades/t1'), newTrade()))
    await assertFails(
      setDoc(
        doc(db, 'trades/t2'),
        newTrade({ fromUid: OTHER.uid, toUid: GUEST.uid, participants: [OTHER.uid, GUEST.uid] }),
      ),
    )
    await assertFails(setDoc(doc(db, 'trades/t3'), newTrade({ status: 'accepted' })))
    await assertFails(setDoc(doc(db, 'trades/t4'), newTrade({ received: { amigo: true } })))
    await assertFails(setDoc(doc(db, 'trades/t5'), newTrade({ give: [], get: [] })))
    // O admin não tem anúncio nesta caderneta: não se lhe pode propor.
    await assertFails(
      setDoc(
        doc(db, 'trades/t6'),
        newTrade({ toUid: ADMIN.uid, participants: [GUEST.uid, ADMIN.uid] }),
      ),
    )
  })

  it('só os participantes leem, e a query tem de filtrar por participante', async () => {
    await seedTrade('t1', 'pending')
    await assertSucceeds(getDoc(doc(as(GUEST), 'trades/t1')))
    await assertSucceeds(getDoc(doc(as(OTHER), 'trades/t1')))
    await assertFails(getDoc(doc(as(ADMIN), 'trades/t1')))
    await assertSucceeds(
      getDocs(
        query(
          collection(as(OTHER), 'trades'),
          where('participants', 'array-contains', OTHER.uid),
          orderBy('updatedAt', 'desc'),
        ),
      ),
    )
    await assertFails(getDocs(collection(as(OTHER), 'trades')))
  })

  it('só o destinatário aceita ou recusa', async () => {
    await seedTrade('t1', 'pending')
    await assertFails(set(GUEST, 't1', { status: 'accepted' }))
    await assertFails(set(OTHER, 't1', { status: 'completed' }))
    await assertFails(set(OTHER, 't1', { status: 'accepted', get: ['1', '2'] }))
    await assertSucceeds(set(OTHER, 't1', { status: 'accepted' }))
    await seedTrade('t2', 'pending')
    await assertSucceeds(set(OTHER, 't2', { status: 'rejected' }))
    await assertFails(set(OTHER, 't2', { status: 'accepted' }))
  })

  it('cancelar: quem propôs enquanto pendente; qualquer um depois de aceite, se ninguém recebeu', async () => {
    await seedTrade('t1', 'pending')
    await assertFails(set(OTHER, 't1', { status: 'cancelled' }))
    await assertSucceeds(set(GUEST, 't1', { status: 'cancelled' }))
    await seedTrade('t2', 'accepted')
    await assertSucceeds(set(OTHER, 't2', { status: 'cancelled' }))
    await seedTrade('t3', 'accepted', { outro: true })
    await assertFails(set(GUEST, 't3', { status: 'cancelled' }))
  })

  it('"Recebi os cromos": cada um marca só o seu lado; a segunda confirmação conclui', async () => {
    await seedTrade('t1', 'accepted')
    await assertFails(set(GUEST, 't1', { received: { outro: true }, status: 'accepted' }))
    await assertFails(set(GUEST, 't1', { received: { amigo: true }, status: 'completed' }))
    await assertSucceeds(set(GUEST, 't1', { received: { amigo: true }, status: 'accepted' }))
    await assertFails(set(GUEST, 't1', { received: { amigo: true }, status: 'accepted' }))
    await assertFails(
      set(OTHER, 't1', { received: { amigo: true, outro: true }, status: 'accepted' }),
    )
    await assertSucceeds(
      set(OTHER, 't1', { received: { amigo: true, outro: true }, status: 'completed' }),
    )
    await assertFails(set(OTHER, 't1', { status: 'cancelled' }))
  })

  it('WhatsApp no perfil: só com indicativo e com a declaração de 16+', async () => {
    const me = doc(as(GUEST), 'users/amigo')
    await assertFails(setDoc(me, { whatsapp: '351912345678' }))
    await assertFails(setDoc(me, { whatsapp: '+351 912', whatsappAdultAt: serverTimestamp() }))
    // Só telemóveis portugueses (9 dígitos a começar por 9).
    await assertFails(setDoc(me, { whatsapp: '351212345678', whatsappAdultAt: serverTimestamp() }))
    await assertFails(setDoc(me, { whatsapp: '447700900123', whatsappAdultAt: serverTimestamp() }))
    await assertSucceeds(
      setDoc(me, { whatsapp: '351912345678', whatsappAdultAt: serverTimestamp() }),
    )
    await assertSucceeds(setDoc(me, { whatsapp: null }, { merge: true }))
  })

  it('numa troca aceite cada um partilha só o seu WhatsApp, igual ao do perfil', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users/amigo'), {
        whatsapp: '351912345678',
        whatsappAdultAt: new Date(),
      })
      await setDoc(doc(ctx.firestore(), 'users/outro'), { whatsapp: '351934567890' })
    })
    await seedTrade('t0', 'pending')
    await assertFails(set(GUEST, 't0', { 'contacts.amigo': '351912345678' }))
    await seedTrade('t1', 'accepted')
    await assertFails(set(GUEST, 't1', { 'contacts.amigo': '351900000000' }))
    await assertFails(set(GUEST, 't1', { 'contacts.outro': '351912345678' }))
    await assertFails(set(GUEST, 't1', { 'contacts.amigo': '351912345678', status: 'completed' }))
    await assertSucceeds(set(GUEST, 't1', { 'contacts.amigo': '351912345678' }))
    // O outro não fez a declaração de 16+: não partilha.
    await assertFails(set(OTHER, 't1', { 'contacts.outro': '351934567890' }))
    await assertSucceeds(set(GUEST, 't1', { 'contacts.amigo': deleteField() }))
    // Depois de acabar, só se pode tirar (sem mexer na data), nunca pôr.
    await seedTrade('t2', 'completed')
    await assertFails(set(GUEST, 't2', { 'contacts.amigo': '351912345678' }))
    await env.withSecurityRulesDisabled(async (ctx) => {
      await updateDoc(doc(ctx.firestore(), 'trades/t2'), { 'contacts.amigo': '351912345678' })
    })
    await assertFails(updateDoc(doc(as(OTHER), 'trades/t2'), { 'contacts.amigo': deleteField() }))
    await assertSucceeds(
      updateDoc(doc(as(GUEST), 'trades/t2'), { 'contacts.amigo': deleteField() }),
    )
  })

  it('WhatsApp à parte: quem propõe grava ao enviar, o outro só lê depois de aceite', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users/amigo'), {
        whatsapp: '351912345678',
        whatsappAdultAt: new Date(),
      })
      await setDoc(doc(ctx.firestore(), 'users/outro'), {
        whatsapp: '351934567890',
        whatsappAdultAt: new Date(),
      })
    })
    // Proposta e contacto na mesma escrita.
    const g = as(GUEST)
    const batch = writeBatch(g)
    batch.set(doc(g, 'trades/w1'), newTrade())
    batch.set(doc(g, 'trades/w1/contacts/amigo'), { whatsapp: '351912345678' })
    await assertSucceeds(batch.commit())
    // Número diferente do perfil, ou em nome de outro: não.
    await assertFails(setDoc(doc(g, 'trades/w1/contacts/amigo'), { whatsapp: '351900000000' }))
    await assertFails(setDoc(doc(g, 'trades/w1/contacts/outro'), { whatsapp: '351934567890' }))
    // Pendente: o destinatário ainda não lê; o próprio sim.
    const o = as(OTHER)
    await assertFails(getDoc(doc(o, 'trades/w1/contacts/amigo')))
    await assertFails(getDocs(collection(o, 'trades/w1/contacts')))
    await assertSucceeds(getDoc(doc(g, 'trades/w1/contacts/amigo')))
    // Aceite: lê logo, e grava o seu.
    await assertSucceeds(
      updateDoc(doc(o, 'trades/w1'), { status: 'accepted', updatedAt: serverTimestamp() }),
    )
    await assertSucceeds(getDoc(doc(o, 'trades/w1/contacts/amigo')))
    await assertSucceeds(getDocs(collection(o, 'trades/w1/contacts')))
    await assertSucceeds(setDoc(doc(o, 'trades/w1/contacts/outro'), { whatsapp: '351934567890' }))
    // Quem não participa nunca lê.
    await assertFails(getDoc(doc(as(ADMIN), 'trades/w1/contacts/amigo')))
    // Depois de acabar não se grava, mas cada um apaga o seu.
    await env.withSecurityRulesDisabled(async (ctx) => {
      await updateDoc(doc(ctx.firestore(), 'trades/w1'), { status: 'completed' })
    })
    await assertFails(setDoc(doc(g, 'trades/w1/contacts/amigo'), { whatsapp: '351912345678' }))
    await assertFails(deleteDoc(doc(g, 'trades/w1/contacts/outro')))
    await assertSucceeds(deleteDoc(doc(g, 'trades/w1/contacts/amigo')))
  })

  it('não se confirma receção de uma proposta por aceitar, e nunca se apaga', async () => {
    await seedTrade('t1', 'pending')
    await assertFails(set(OTHER, 't1', { received: { outro: true }, status: 'pending' }))
    await assertFails(deleteDoc(doc(as(GUEST), 'trades/t1')))
  })
})

/** Recusar e gravar a recusa na mesma escrita, como a app faz. */
async function reject(id: string, rejected: unknown[], extra: Record<string, unknown> = {}) {
  const o = as(OTHER)
  const batch = writeBatch(o)
  batch.update(doc(o, `trades/${id}`), { status: 'rejected', updatedAt: serverTimestamp() })
  batch.set(doc(o, 'tradeRejections/liga-26-27_amigo_outro'), {
    albumId: 'liga-26-27',
    fromUid: GUEST.uid,
    toUid: OTHER.uid,
    tradeId: id,
    rejected,
    ...extra,
  })
  return batch.commit()
}

describe('contra abusos nas trocas', () => {
  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore()
      await setDoc(doc(db, 'tradeListings/liga-26-27_outro'), {
        ...listing(OTHER),
        updatedAt: new Date(),
      })
      await setDoc(doc(db, 'tradeListings/liga-26-27_amigo'), {
        ...listing(GUEST),
        updatedAt: new Date(),
      })
    })
  })

  const block = (by: typeof GUEST, who: typeof GUEST, extra: Record<string, unknown> = {}) =>
    setDoc(doc(as(by), `blocks/${by.uid}_${who.uid}`), {
      blocker: by.uid,
      blocked: who.uid,
      blockedName: who.uid,
      createdAt: serverTimestamp(),
      ...extra,
    })

  it('bloquear: só em nome próprio; os dois leem; só quem bloqueou desbloqueia', async () => {
    await assertFails(block(GUEST, GUEST))
    await assertFails(
      setDoc(doc(as(GUEST), 'blocks/outro_amigo'), {
        blocker: OTHER.uid,
        blocked: GUEST.uid,
        blockedName: 'x',
        createdAt: serverTimestamp(),
      }),
    )
    await assertFails(block(OTHER, GUEST, { extra: 1 }))
    await assertSucceeds(block(OTHER, GUEST))
    await assertSucceeds(getDoc(doc(as(OTHER), 'blocks/outro_amigo')))
    await assertSucceeds(getDoc(doc(as(GUEST), 'blocks/outro_amigo')))
    await assertFails(getDoc(doc(as(ADMIN), 'blocks/outro_amigo')))
    await assertSucceeds(
      getDocs(query(collection(as(GUEST), 'blocks'), where('blocked', '==', GUEST.uid))),
    )
    await assertSucceeds(
      getDocs(query(collection(as(OTHER), 'blocks'), where('blocker', '==', OTHER.uid))),
    )
    await assertFails(getDocs(collection(as(GUEST), 'blocks')))
    await assertFails(deleteDoc(doc(as(GUEST), 'blocks/outro_amigo')))
    await assertSucceeds(deleteDoc(doc(as(OTHER), 'blocks/outro_amigo')))
  })

  it('com bloqueio, nenhum dos dois propõe ao outro nem aceita propostas antigas', async () => {
    await seedTrade('old', 'pending')
    await assertSucceeds(block(OTHER, GUEST))
    await assertFails(setDoc(doc(as(GUEST), 'trades/n1'), newTrade()))
    await assertFails(
      setDoc(
        doc(as(OTHER), 'trades/n2'),
        newTrade({ fromUid: OTHER.uid, toUid: GUEST.uid, participants: [OTHER.uid, GUEST.uid] }),
      ),
    )
    await assertFails(set(OTHER, 'old', { status: 'accepted' }))
    await assertSucceeds(set(OTHER, 'old', { status: 'rejected' }))
    // Desbloqueado, volta a poder.
    await assertSucceeds(deleteDoc(doc(as(OTHER), 'blocks/outro_amigo')))
    await assertSucceeds(setDoc(doc(as(GUEST), 'trades/n3'), newTrade()))
  })

  it('não há cromos repetidos dentro de uma proposta', async () => {
    await assertFails(setDoc(doc(as(GUEST), 'trades/d1'), newTrade({ give: ['1', '1'] })))
  })

  it('uma proposta recusada não se repete igual; uma diferente passa', async () => {
    await seedTrade('t1', 'pending')
    // Antes da primeira recusa o documento não existe, mas lê-se (vazio).
    await assertSucceeds(getDoc(doc(as(OTHER), 'tradeRejections/liga-26-27_amigo_outro')))
    await assertSucceeds(getDoc(doc(as(GUEST), 'tradeRejections/liga-26-27_amigo_outro')))
    const entry = { give: ['1'], get: ['3'] }
    // A recusa tem de ser igual à proposta e de quem a recusa.
    await assertFails(reject('t1', [{ give: ['1'], get: ['4'] }]))
    await assertFails(reject('t1', [entry], { toUid: GUEST.uid }))
    await assertSucceeds(reject('t1', [entry]))
    // Quem propôs lê a lista (para a app avisar); não a apaga.
    await assertSucceeds(getDoc(doc(as(GUEST), 'tradeRejections/liga-26-27_amigo_outro')))
    await assertFails(getDoc(doc(as(ADMIN), 'tradeRejections/liga-26-27_amigo_outro')))
    await assertFails(deleteDoc(doc(as(GUEST), 'tradeRejections/liga-26-27_amigo_outro')))
    // Sem recusar a proposta não se grava nada.
    await seedTrade('t2', 'pending')
    await assertFails(
      setDoc(doc(as(OTHER), 'tradeRejections/liga-26-27_amigo_outro'), {
        albumId: 'liga-26-27',
        fromUid: GUEST.uid,
        toUid: OTHER.uid,
        tradeId: 't2',
        rejected: [entry, entry],
      }),
    )

    const g = as(GUEST)
    // Igual (mesmo noutra ordem): recusada.
    await assertFails(setDoc(doc(g, 'trades/r1'), newTrade()))
    // Diferente: passa.
    await assertSucceeds(setDoc(doc(g, 'trades/r2'), newTrade({ get: ['3', '4'] })))
    await assertSucceeds(setDoc(doc(g, 'trades/r3'), newTrade({ give: [], get: ['3'] })))
    // A mesma proposta ao contrário (de outro para amigo) não conta.
    await assertSucceeds(
      setDoc(
        doc(as(OTHER), 'trades/r4'),
        newTrade({ fromUid: OTHER.uid, toUid: GUEST.uid, participants: [OTHER.uid, GUEST.uid] }),
      ),
    )

    // Uma segunda recusa junta-se à lista; as duas ficam travadas, por qualquer ordem.
    await seedTrade('t3', 'pending')
    await env.withSecurityRulesDisabled(async (ctx) => {
      await updateDoc(doc(ctx.firestore(), 'trades/t3'), { give: ['1', '2'], get: ['3', '4'] })
    })
    const entry2 = { give: ['1', '2'], get: ['3', '4'] }
    await assertFails(reject('t3', [entry2]))
    await assertSucceeds(reject('t3', [entry, entry2]))
    await assertFails(setDoc(doc(g, 'trades/r5'), newTrade()))
    await assertFails(setDoc(doc(g, 'trades/r6'), newTrade({ give: ['2', '1'], get: ['4', '3'] })))
    await assertSucceeds(setDoc(doc(g, 'trades/r7'), newTrade({ give: ['2'], get: ['4', '3'] })))
  })

  it('guarda as últimas 20 recusas (a mais antiga sai)', async () => {
    const old = Array.from({ length: 20 }, (_, i) => ({ give: [`x${i}`], get: ['3'] }))
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'tradeRejections/liga-26-27_amigo_outro'), {
        albumId: 'liga-26-27',
        fromUid: GUEST.uid,
        toUid: OTHER.uid,
        tradeId: 'antiga',
        rejected: old,
      })
    })
    await assertFails(setDoc(doc(as(GUEST), 'trades/z0'), newTrade({ give: ['x19'] })))
    await seedTrade('t1', 'pending')
    const entry = { give: ['1'], get: ['3'] }
    await assertFails(reject('t1', [...old, entry]))
    await assertSucceeds(reject('t1', [...old.slice(1), entry]))
    await assertSucceeds(setDoc(doc(as(GUEST), 'trades/z1'), newTrade({ give: ['x0'] })))
    await assertFails(setDoc(doc(as(GUEST), 'trades/z2'), newTrade({ give: ['x1'] })))
  })
})

const request = (u: { email: string }, extra: Record<string, unknown> = {}) => ({
  email: u.email,
  name: 'Estranho',
  locality: 'Braga',
  source: 'amigo',
  note: 'Amigo do Rui, do futebol de terça',
  status: 'pending',
  createdAt: serverTimestamp(),
  ...extra,
})

describe('pedidos de acesso', () => {
  it('quem não tem convite pede acesso, vê o seu pedido e corrige-o enquanto está pendente', async () => {
    const db = as(STRANGER)
    const ref = doc(db, 'accessRequests', STRANGER.uid)
    await assertSucceeds(setDoc(ref, request(STRANGER)))
    await assertSucceeds(getDoc(ref))
    await assertSucceeds(setDoc(ref, request(STRANGER, { locality: 'Porto' })))
    await assertFails(getDoc(doc(as(OTHER), 'accessRequests', STRANGER.uid)))
  })

  it('o pedido tem de ser da própria conta, verificada, completo e pendente', async () => {
    await assertFails(setDoc(doc(as(STRANGER), 'accessRequests', OTHER.uid), request(STRANGER)))
    await assertFails(setDoc(doc(as(STRANGER), 'accessRequests', STRANGER.uid), request(OTHER)))
    await assertFails(
      setDoc(doc(as(STRANGER, false), 'accessRequests', STRANGER.uid), request(STRANGER)),
    )
    await assertFails(
      setDoc(doc(as(STRANGER), 'accessRequests', STRANGER.uid), request(STRANGER, { note: '' })),
    )
    await assertFails(
      setDoc(
        doc(as(STRANGER), 'accessRequests', STRANGER.uid),
        request(STRANGER, { status: 'accepted' }),
      ),
    )
    await assertFails(
      setDoc(
        doc(as(STRANGER), 'accessRequests', STRANGER.uid),
        request(STRANGER, { source: 'vizinho' }),
      ),
    )
  })

  it('só o admin aceita ou recusa, e depois quem pediu já não o muda', async () => {
    await setDoc(doc(as(STRANGER), 'accessRequests', STRANGER.uid), request(STRANGER))
    const theirs = doc(as(STRANGER), 'accessRequests', STRANGER.uid)
    await assertFails(updateDoc(theirs, { status: 'accepted', decidedAt: serverTimestamp() }))
    const admin = doc(as(ADMIN), 'accessRequests', STRANGER.uid)
    await assertSucceeds(getDocs(query(collection(as(ADMIN), 'accessRequests'))))
    await assertFails(getDocs(query(collection(as(GUEST), 'accessRequests'))))
    await assertFails(updateDoc(admin, { status: 'accepted', note: 'mudado' }))
    await assertSucceeds(updateDoc(admin, { status: 'rejected', decidedAt: serverTimestamp() }))
    await assertFails(setDoc(theirs, request(STRANGER)))
    await assertSucceeds(deleteDoc(admin))
  })

  it('o admin lê os perfis para saber quem já entrou; os convidados não', async () => {
    await setDoc(doc(as(GUEST), 'users', GUEST.uid), { displayName: 'Amigo', email: GUEST.email })
    await assertSucceeds(getDocs(collection(as(ADMIN), 'users')))
    await assertFails(getDocs(collection(as(GUEST), 'users')))
  })
})

describe('Paga-me um café (config/apoio)', () => {
  it('convidados leem, só admins escrevem, com formato válido', async () => {
    const apoio = { mbway: '912345678', revolut: 'nome' }
    await assertSucceeds(setDoc(doc(as(ADMIN), 'config/apoio'), apoio))
    await assertSucceeds(getDoc(doc(as(GUEST), 'config/apoio')))
    await assertFails(getDoc(doc(as(STRANGER), 'config/apoio')))
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'config/apoio')))
    await assertFails(setDoc(doc(as(GUEST), 'config/apoio'), apoio))
    await assertFails(setDoc(doc(as(ADMIN), 'config/apoio'), { ...apoio, mbway: '91 234' }))
    await assertFails(setDoc(doc(as(ADMIN), 'config/apoio'), { ...apoio, outro: 'x' }))
    await assertFails(setDoc(doc(as(ADMIN), 'config/apoio'), { ...apoio, revolut: 'a/b' }))
  })
})
