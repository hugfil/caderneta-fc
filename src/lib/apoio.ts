import { doc, getDoc, setDoc } from 'firebase/firestore'
import { db } from './firebase'

/**
 * Dados para contribuir ("Paga-me um café"), em config/apoio no Firestore e não no código:
 * o repositório pode estar público. Só convidados com sessão iniciada os conseguem ler.
 *   mbway:   número de telemóvel (só se copia, não se mostra)
 *   revolut: nome de utilizador do Revolut (revolut.me/<nome>)
 */
export type Apoio = { mbway?: string; revolut?: string }

// Lido uma vez por sessão (o Perfil pede-o ao abrir), para a folha abrir já com os dados.
let cache: Apoio | null = null
let pending: Promise<Apoio> | null = null

/** Dados já carregados, ou null se ainda não chegaram. */
export const cachedApoio = () => cache

export function loadApoio(): Promise<Apoio> {
  if (cache) return Promise.resolve(cache)
  pending ??= fetchApoio()
    .then((a) => (cache = a))
    .finally(() => {
      pending = null
    })
  return pending
}

async function fetchApoio(): Promise<Apoio> {
  const snap = await getDoc(doc(db, 'config', 'apoio'))
  const d = snap.data() ?? {}
  return {
    mbway: typeof d.mbway === 'string' ? d.mbway.replace(/\D/g, '') : undefined,
    revolut: typeof d.revolut === 'string' ? d.revolut.replace(/^@/, '') : undefined,
  }
}

/** Só admins (ver firestore.rules). Guarda só dígitos no MB WAY e o nome sem "@" no Revolut. */
export async function saveApoio(a: Apoio) {
  const next = {
    mbway: (a.mbway ?? '').replace(/\D/g, ''),
    revolut: (a.revolut ?? '').trim().replace(/^@/, ''),
  }
  await setDoc(doc(db, 'config', 'apoio'), next)
  cache = next
}
