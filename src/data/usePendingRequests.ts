import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { useAuth } from '../auth/context'
import { db } from '../lib/firebase'
import { reportError } from '../lib/status'

/** Número de pedidos de acesso por responder (só para admins; os outros recebem 0). */
export function usePendingRequests() {
  const { isAdmin } = useAuth()
  const [count, setCount] = useState(0)
  useEffect(() => {
    if (!isAdmin) return
    return onSnapshot(
      query(collection(db, 'accessRequests'), where('status', '==', 'pending')),
      (snap) => setCount(snap.size),
      (err) => reportError('Pedidos de acesso', err),
    )
  }, [isAdmin])
  return isAdmin ? count : 0
}
