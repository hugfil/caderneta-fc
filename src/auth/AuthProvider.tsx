import { FirebaseError } from 'firebase/app'
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth'
import { doc, getDocFromServer, serverTimestamp, setDoc } from 'firebase/firestore'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { auth, db } from '../lib/firebase'
import { AuthContext, type AccessStatus, type AuthState } from './context'

/**
 * Confirma o acesso lendo o próprio perfil (users/{uid}). As regras só o permitem a convidados,
 * por isso um "permission-denied" quer dizer que o email não está em config/access.
 * Na primeira entrada cria o perfil.
 */
async function checkAccess(user: User): Promise<AccessStatus> {
  const ref = doc(db, 'users', user.uid)
  try {
    const snap = await getDocFromServer(ref)
    if (!snap.exists()) {
      await setDoc(ref, {
        displayName: user.displayName ?? user.email ?? 'Colecionador',
        photoURL: user.photoURL ?? null,
        email: user.email,
        createdAt: serverTimestamp(),
      })
    }
    return 'ready'
  } catch (err) {
    if (err instanceof FirebaseError && err.code === 'permission-denied') return 'denied'
    console.error('Não foi possível confirmar o acesso', err)
    return 'error'
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [status, setStatus] = useState<AccessStatus>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        setUser(u)
        setStatus(u ? 'checking' : 'signedOut')
      }),
    [],
  )

  useEffect(() => {
    if (!user) return
    let cancelled = false
    checkAccess(user).then((s) => {
      if (!cancelled) setStatus(s)
    })
    return () => {
      cancelled = true
    }
  }, [user, attempt])

  const signInWithGoogle = useCallback(async () => {
    const provider = new GoogleAuthProvider()
    provider.setCustomParameters({ prompt: 'select_account' })
    await signInWithPopup(auth, provider)
  }, [])

  const signOut = useCallback(() => fbSignOut(auth), [])

  const retry = useCallback(() => {
    setStatus('checking')
    setAttempt((n) => n + 1)
  }, [])

  const value = useMemo<AuthState>(
    () => ({ status, user, signInWithGoogle, signOut, retry }),
    [status, user, signInWithGoogle, signOut, retry],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
