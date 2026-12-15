import {
  deleteUser,
  EmailAuthProvider,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  updatePassword,
  type User,
} from 'firebase/auth'
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  query,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { db } from './firebase'
import { markWeakPassword } from './password'

/** O Firebase só deixa apagar a conta se o login for recente (uns 5 minutos). */
export function needsReauth(user: User) {
  const last = Date.parse(user.metadata.lastSignInTime ?? '')
  return !last || Date.now() - last > 4 * 60 * 1000
}

export function usesPassword(user: User) {
  return user.providerData.some((p) => p.providerId === 'password')
}

/** Volta a pedir o login (Google ou palavra-passe) antes de apagar a conta. */
export async function reauth(user: User, password?: string) {
  if (password !== undefined && user.email)
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password))
  else {
    const provider = new GoogleAuthProvider()
    provider.setCustomParameters({ login_hint: user.email ?? '' })
    await reauthenticateWithPopup(user, provider)
  }
}

/** Muda a palavra-passe: o Firebase pede a atual outra vez antes. */
export async function changePassword(user: User, current: string, next: string) {
  await reauth(user, current)
  await updatePassword(user, next)
  markWeakPassword(user.uid, false)
}

/** Tudo o que é meu no Firestore: perfil, coleções e histórico de saquetas (para "Exportar dados"). */
export async function exportMyData(user: User) {
  const profile = await getDoc(doc(db, 'users', user.uid))
  const cols = await getDocs(collection(db, 'users', user.uid, 'collections'))
  const collections = await Promise.all(
    cols.docs.map(async (c) => {
      const packs = await getDocs(collection(c.ref, 'packs'))
      return {
        albumId: c.id,
        ...plain(c.data()),
        packs: packs.docs.map((p) => ({ id: p.id, ...plain(p.data()) })),
      }
    }),
  )
  return {
    exportedAt: new Date().toISOString(),
    account: { uid: user.uid, email: user.email, displayName: user.displayName },
    profile: plain(profile.data() ?? {}),
    collections,
  }
}

/**
 * Apaga os meus dados e depois a conta. As propostas de troca não se apagam: são também do
 * outro convidado (ficam no histórico dele só com o meu primeiro nome e os números trocados),
 * mas o WhatsApp que lá partilhei é tirado.
 */
export async function deleteAccount(user: User) {
  const uid = user.uid
  const cols = await getDocs(collection(db, 'users', uid, 'collections'))
  for (const c of cols.docs) {
    // Anúncio de trocas desta caderneta (se existir).
    await deleteDoc(doc(db, 'tradeListings', `${c.id}_${uid}`)).catch(() => undefined)
    const packs = await getDocs(collection(c.ref, 'packs'))
    // Lotes de 400 (o limite do Firestore é 500 operações por escrita).
    for (let i = 0; i < packs.docs.length; i += 400) {
      const batch = writeBatch(db)
      for (const p of packs.docs.slice(i, i + 400)) batch.delete(p.ref)
      await batch.commit()
    }
    await deleteDoc(c.ref)
  }
  // O WhatsApp que partilhei em trocas sai de todas.
  const trades = await getDocs(
    query(collection(db, 'trades'), where('participants', 'array-contains', uid)),
  )
  for (const t of trades.docs) {
    if (t.get(`contacts.${uid}`)) await updateDoc(t.ref, { [`contacts.${uid}`]: deleteField() })
    await deleteDoc(doc(t.ref, 'contacts', uid)).catch(() => undefined)
  }
  // Quem bloqueei e as propostas que recusei (para não se repetirem) também saem.
  for (const [name, field] of [
    ['blocks', 'blocker'],
    ['tradeRejections', 'toUid'],
  ] as const) {
    const snap = await getDocs(query(collection(db, name), where(field, '==', uid)))
    for (const d of snap.docs) await deleteDoc(d.ref).catch(() => undefined)
  }
  await deleteDoc(doc(db, 'users', uid))
  await deleteUser(user)
  for (const key of Object.keys(localStorage))
    if (key.startsWith('cfc:') && key.includes(uid)) localStorage.removeItem(key)
}

/** Converte Timestamps do Firestore em texto ISO, para o JSON exportado. */
function plain(data: Record<string, unknown>): Record<string, unknown> {
  return JSON.parse(
    JSON.stringify(data, (_k, v) =>
      v && typeof v === 'object' && typeof v.toDate === 'function' ? v.toDate().toISOString() : v,
    ),
  )
}
