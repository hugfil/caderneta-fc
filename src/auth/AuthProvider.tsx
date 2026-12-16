import { FirebaseError } from 'firebase/app'
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth'
import {
  doc,
  getDoc,
  getDocFromCache,
  getDocFromServer,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { auth, db } from '../lib/firebase'
import { AuthContext, type AccessStatus, type AuthState } from './context'
import { reportError } from '../lib/status'
import { markWeakPassword, passwordOk } from '../lib/password'

/**
 * Para onde volta o botão "Continuar" da página do Firebase (palavra-passe nova, email
 * confirmado). No plano Spark não se pode trocar essa página pela da app, mas pode-se pôr este
 * botão. Fora do computador de desenvolvimento aponta sempre para a app publicada, que é um
 * domínio autorizado (as pré-visualizações não o são).
 */
const emailAction = {
  url: import.meta.env.DEV ? `${window.location.origin}/` : 'https://caderneta-fc.web.app/',
}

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
    reportError('Não foi possível confirmar o acesso', err)
    // Sem rede (ou sem quota): se este telemóvel já entrou antes, abre com os dados em cache.
    // As regras continuam a proteger tudo quando a ligação voltar.
    const cached = await getDocFromCache(ref).catch(() => null)
    return cached?.exists() ? 'ready' : 'error'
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
        // As regras exigem email verificado: as contas de email/palavra-passe confirmam primeiro.
        setStatus(u ? (u.emailVerified ? 'checking' : 'unverified') : 'signedOut')
      }),
    [],
  )

  useEffect(() => {
    if (!user || !user.emailVerified) return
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

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password)
    // Contas antigas podem ter palavras-passe que já não passavam no registo: entram na mesma,
    // mas a app sugere mudar (aviso no Início e no Perfil).
    markWeakPassword(cred.user.uid, !passwordOk(password))
  }, [])

  const signUpWithEmail = useCallback(async (name: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password)
    if (name.trim()) await updateProfile(cred.user, { displayName: name.trim() })
    await sendEmailVerification(cred.user, emailAction)
  }, [])

  const resetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim(), emailAction)
  }, [])

  const resendVerification = useCallback(async () => {
    if (auth.currentUser) await sendEmailVerification(auth.currentUser, emailAction)
  }, [])

  const checkVerified = useCallback(async () => {
    const u = auth.currentUser
    if (!u) return false
    await u.reload()
    if (!u.emailVerified) return false
    await u.getIdToken(true) // token novo com email_verified = true, para as regras
    setStatus('checking')
    setAttempt((n) => n + 1) // volta a correr a verificação de convite

    return true
  }, [])

  const signOut = useCallback(() => fbSignOut(auth), [])

  const retry = useCallback(() => {
    setStatus('checking')
    setAttempt((n) => n + 1)
  }, [])

  const value = useMemo<AuthState>(
    () => ({
      status,
      user,
      isAdmin,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      resetPassword,
      resendVerification,
      checkVerified,
      signOut,
      retry,
    }),
    [
      status,
      user,
      isAdmin,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      resetPassword,
      resendVerification,
      checkVerified,
      signOut,
      retry,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
