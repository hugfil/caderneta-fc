import { readFileSync } from 'node:fs'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

const ADMIN = { uid: 'hugo', email: 'hugo@example.com' }
const GUEST = { uid: 'amigo', email: 'amigo@example.com' }
const STRANGER = { uid: 'estranho', email: 'estranho@example.com' }

let env: RulesTestEnvironment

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
    await setDoc(doc(db, 'albums/liga-26-27'), { name: 'Liga 26/27', status: 'published' })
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
    await assertFails(setDoc(doc(db, 'albums/nova'), { name: 'Nova' }))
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
    await assertSucceeds(setDoc(doc(db, 'albums/nova'), { name: 'Nova', status: 'draft' }))
  })

  it('email com maiúsculas no token também conta', async () => {
    const db = env
      .authenticatedContext(ADMIN.uid, { email: 'HUGO@example.com', email_verified: true })
      .firestore()
    await assertSucceeds(getDoc(doc(db, 'config/access')))
  })
})
