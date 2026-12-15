import { createContext, useContext } from 'react'
import type { Listing, Trade } from '../lib/trades'

export interface ListingsState {
  albumId: string
  listings: Listing[] | null
  error: boolean
  loadedAt: Date | null
}

export interface TradesState {
  /** As minhas propostas (enviadas e recebidas), mais recentes primeiro. Em tempo real. */
  trades: Trade[]
  tradesLoading: boolean
  tradesError: boolean
  /** Quantas propostas precisam de mim (responder ou confirmar que recebi). */
  needsMeCount: number
  /** Liga ou desliga "Aparecer nas sugestões de troca" (publica ou apaga os meus anúncios). */
  setTradingEnabled: (on: boolean) => Promise<void>
  /** Anúncios dos convidados para uma caderneta (lidos a pedido, não em tempo real). */
  listings: ListingsState | null
  loadListings: (albumId: string, fresh?: boolean) => void
  propose: (to: Listing, get: string[], give: string[]) => Promise<void>
  respond: (trade: Trade, accept: boolean) => Promise<void>
  cancel: (trade: Trade) => Promise<void>
  /** "Recebi os cromos": numa transação atualiza a minha caderneta e marca o meu lado. */
  confirmReceived: (trade: Trade) => Promise<void>
  /** Partilha (ou deixa de partilhar) o meu WhatsApp numa troca combinada. */
  shareContact: (trade: Trade, share: boolean) => Promise<void>
}

export const TradesContext = createContext<TradesState | null>(null)

export function useTrades(): TradesState {
  const ctx = useContext(TradesContext)
  if (!ctx) throw new Error('useTrades tem de ser usado dentro de <TradesProvider>')
  return ctx
}
