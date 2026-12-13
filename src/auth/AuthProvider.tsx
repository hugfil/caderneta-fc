import { FirebaseError } from 'firebase/app'
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth'
import { doc, getDoc, getDocFromServer, serverTimestamp, setDoc } from 'firebase/firestore'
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

/** Só os admins conseguem ler config/access (ver firestore.rules). */
async function checkAdmin(): Promise<boolean> {
  try {
    await getDoc(doc(db, 'config', 'access'))
    return true
  } catch {
    return false
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [status, setStatus] = useState<AccessStatus>('loading')
  const [attempt, setAttempt] = useState(0)
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        setUser(u)
        setIsAdmin(false)
        setStatus(u ? 'checking' : 'signedOut')
      }),
    [],
  )

  useEffect(() => {
    if (!user) return
    let cancelled = false
    checkAccess(user).then(async (s) => {
      const admin = s === 'ready' && (await checkAdmin())
      if (cancelled) return
      setIsAdmin(admin)
      setStatus(s)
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
    () => ({ status, user, isAdmin, signInWithGoogle, signOut, retry }),
    [status, user, isAdmin, signInWithGoogle, signOut, retry],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
