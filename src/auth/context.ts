import type { User } from 'firebase/auth'
import { createContext, useContext } from 'react'

export type AccessStatus =
  | 'loading' // a confirmar a sessão
  | 'signedOut'
  | 'checking' // autenticado, a confirmar se está na lista de convidados
  | 'denied' // autenticado mas não convidado
  | 'error' // não foi possível confirmar (rede)
  | 'ready'

export interface AuthState {
  status: AccessStatus
  user: User | null
  /** Pode usar o editor de cadernetas e gerir convidados. */
  isAdmin: boolean
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
  retry: () => void
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth tem de ser usado dentro de <AuthProvider>')
  return ctx
}
