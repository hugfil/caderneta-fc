// Pedidos de acesso (accessRequests/{uid}): quem entra sem convite pede acesso ao admin.
import { doc, serverTimestamp, setDoc, type Timestamp } from 'firebase/firestore'
import { db } from './firebase'

export type RequestSource = 'amigo' | 'familiar' | 'outro'
export type RequestStatus = 'pending' | 'accepted' | 'rejected'

export interface AccessRequest {
  email: string
  name: string
  locality: string
  source: RequestSource
  /** Quem é, ou quem lhe falou da app (texto livre). */
  note: string
  status: RequestStatus
  createdAt?: Timestamp
  decidedAt?: Timestamp
}

export const SOURCES: { value: RequestSource; label: string }[] = [
  { value: 'amigo', label: 'Amigo' },
  { value: 'familiar', label: 'Familiar' },
  { value: 'outro', label: 'Outro' },
]

export const sourceLabel = (s: RequestSource) => SOURCES.find((o) => o.value === s)?.label ?? s

/** Limites iguais aos de firestore.rules (validRequest). */
export const LIMITS = { name: 60, locality: 60, note: 300 }

export const requestRef = (uid: string) => doc(db, 'accessRequests', uid)

export function sendRequest(
  uid: string,
  email: string,
  data: { name: string; locality: string; source: RequestSource; note: string },
) {
  return setDoc(requestRef(uid), {
    email: email.toLowerCase(),
    name: data.name.trim().slice(0, LIMITS.name),
    locality: data.locality.trim().slice(0, LIMITS.locality),
    source: data.source,
    note: data.note.trim().slice(0, LIMITS.note),
    status: 'pending',
    createdAt: serverTimestamp(),
  })
}
