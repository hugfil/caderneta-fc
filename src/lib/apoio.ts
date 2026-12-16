import { doc, getDoc } from 'firebase/firestore'
import { db } from './firebase'

/**
 * Dados para contribuir ("Paga-me uma"), em config/apoio no Firestore e não no código:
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
