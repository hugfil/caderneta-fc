import { createContext, useContext } from 'react'
import type { Album, Counts } from '../lib/album'

export interface CollectionDoc {
  counts: Counts
  status: 'active' | 'closed'
}

export interface UserDataState {
  /** Ainda a carregar o perfil, a caderneta ativa ou a coleção. */
  loading: boolean
  activeAlbumId: string | null
  album: Album | null
  collection: CollectionDoc | null
  /** Escolhe a caderneta ativa (cria a coleção na primeira vez). */
  startAlbum: (albumId: string) => Promise<void>
  /** Define quantos exemplares tenho de um cromo (0 = em falta). */
  setCount: (n: string, value: number) => void
}

export const UserDataContext = createContext<UserDataState | null>(null)

export function useUserData(): UserDataState {
  const ctx = useContext(UserDataContext)
  if (!ctx) throw new Error('useUserData tem de ser usado dentro de <UserDataProvider>')
  return ctx
}
