import { createContext, useContext } from 'react'
import type { Album, Counts } from '../lib/album'
import type { PackSummary } from '../lib/pack'
import type { CollectionStats } from '../lib/stats'

export interface CollectionDoc {
  counts: Counts
  status: 'active' | 'closed'
  /** Contadores para as conquistas (saquetas e sorte). */
  stats: CollectionStats
}

/** Uma saqueta registada (users/{uid}/collections/{albumId}/packs/{id}). */
export interface Pack extends PackSummary {
  id: string
  numbers: string[]
  createdAt: Date
  /** Ainda só está no telemóvel (sem rede): sincroniza sozinha quando voltar. */
  pending: boolean
}

/** Perfil visível (Perfil, Início e trocas): editável, para contas Google e de email. */
export interface Profile {
  displayName: string
  /** Foto a mostrar: a escolhida na app (data URL), senão a da conta Google, senão null. */
  photo: string | null
  /** Foto escolhida na app (data URL), se houver. */
  avatar: string | null
  /** WhatsApp para combinar trocas (só dígitos, com indicativo), se a pessoa o pôs (16+). */
  whatsapp: string | null
}

export interface UserDataState {
  profile: Profile
  /** Grava o nome e a foto. photo: data URL, o URL da foto Google, ou null (iniciais). */
  saveProfile: (p: { displayName: string; photo: string | null }) => void
  /** Grava o WhatsApp (com a declaração de 16+ e de responsabilidade) ou apaga-o (null). */
  saveWhatsapp: (digits: string | null) => Promise<void>
  /** Ainda a carregar o perfil, a caderneta ativa ou a coleção. */
  loading: boolean
  activeAlbumId: string | null
  /** Aparece nas sugestões de troca dos outros convidados (opt-in, no Perfil ou em Trocas). */
  tradingEnabled: boolean
  album: Album | null
  collection: CollectionDoc | null
  /** Todas as minhas coleções, por id da caderneta (ativa, em curso e fechadas). */
  collections: Record<string, CollectionDoc>
  /** Fecha uma caderneta (sai do dia a dia, fica no histórico) ou volta a abri-la. */
  setCollectionStatus: (albumId: string, status: CollectionDoc['status']) => void
  /** Escolhe a caderneta ativa (cria a coleção na primeira vez). */
  startAlbum: (albumId: string) => Promise<void>
  /** Define quantos exemplares tenho de um cromo (0 = em falta). */
  setCount: (n: string, value: number) => void
  /** Últimas saquetas da caderneta ativa (mais recente primeiro). */
  recentPacks: Pack[]
  /** Guarda uma saqueta numa só escrita (contagens + histórico). Funciona offline. */
  savePack: (numbers: string[], summary: PackSummary) => Pack | null
  /** Retira da caderneta os cromos de uma saqueta e apaga-a do histórico. */
  undoPack: (pack: Pick<Pack, 'id' | 'numbers'>) => void
}

export const UserDataContext = createContext<UserDataState | null>(null)

export function useUserData(): UserDataState {
  const ctx = useContext(UserDataContext)
  if (!ctx) throw new Error('useUserData tem de ser usado dentro de <UserDataProvider>')
  return ctx
}
