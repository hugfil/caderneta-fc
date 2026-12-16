import { doc, getDoc, setDoc } from 'firebase/firestore'
import { db } from './firebase'

/**
 * Dados para contribuir ("Paga-me um café"), em config/apoio no Firestore e não no código:
 * o repositório pode estar público. Só convidados com sessão iniciada os conseguem ler.
 *   mbway:   número de telemóvel (só se copia, não se mostra)
 *   revolut: nome de utilizador do Revolut (revolut.me/<nome>)
 */
export type Apoio = { mbway?: string; revolut?: string }

export async function loadApoio(): Promise<Apoio> {
  const snap = await getDoc(doc(db, 'config', 'apoio'))
  const d = snap.data() ?? {}
  return {
    mbway: typeof d.mbway === 'string' ? d.mbway.replace(/\D/g, '') : undefined,
    revolut: typeof d.revolut === 'string' ? d.revolut.replace(/^@/, '') : undefined,
  }
}

/** Só admins (ver firestore.rules). Guarda só dígitos no MB WAY e o nome sem "@" no Revolut. */
export async function saveApoio(a: Apoio) {
  await setDoc(doc(db, 'config', 'apoio'), {
    mbway: (a.mbway ?? '').replace(/\D/g, ''),
    revolut: (a.revolut ?? '').trim().replace(/^@/, ''),
  })
}
