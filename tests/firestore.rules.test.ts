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
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

const ADMIN = { uid: 'hugo', email: 'hugo@example.com' }
const GUEST = { uid: 'amigo', email: 'amigo@example.com' }
const STRANGER = { uid: 'estranho', email: 'estranho@example.com' }

let env: RulesTestEnvironment

const album = (status: string, name = 'Liga 26/27') => ({
  name,
  status,
  sections: [{ id: 'SLB', name: 'SL Benfica', color: '#e30613', range: [1, 2] }],
  categories: [],
  stickers: [{ n: '1', name: 'A', pos: '', section: 'SLB', type: '', rarity: 0 }],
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
      allowedEmails: [GUEST.email],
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

  it('não vê a lista de convidados', async () => {
    await assertFails(getDoc(doc(as(GUEST), 'config/access')))
  })

  it('com email não verificado fica de fora', async () => {
    await assertFails(getDoc(doc(as(GUEST, false), 'albums/liga-26-27')))
  })

  it('não escreve em coleções desconhecidas', async () => {
    await assertFails(setDoc(doc(as(GUEST), 'trades/x'), { a: 1 }))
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
