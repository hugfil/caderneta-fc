import type { User } from 'firebase/auth'
import { createContext, useContext } from 'react'

export type AccessStatus =
  | 'loading' // a confirmar a sessão
  | 'signedOut'
  | 'checking' // autenticado, a confirmar se está na lista de convidados
  | 'unverified' // conta de email/palavra-passe com o email ainda por confirmar
  | 'denied' // autenticado mas não convidado
  | 'error' // não foi possível confirmar (rede)
  | 'ready'

export interface AuthState {
  status: AccessStatus
  user: User | null
  /** Pode usar o editor de cadernetas e gerir convidados. */
  isAdmin: boolean
  signInWithGoogle: () => Promise<void>
  signInWithEmail: (email: string, password: string) => Promise<void>
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>
  resetPassword: (email: string) => Promise<void>
  resendVerification: () => Promise<void>
  /** Volta a ler a conta depois de o utilizador confirmar o email. */
  checkVerified: () => Promise<boolean>
  signOut: () => Promise<void>
  retry: () => void
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth tem de ser usado dentro de <AuthProvider>')
  return ctx
}
