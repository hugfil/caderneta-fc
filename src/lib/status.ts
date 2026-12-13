import { useSyncExternalStore } from 'react'

/**
 * Estado global da ligação ao Firestore, para os avisos no topo da app:
 * - quota: o plano Spark esgotou a quota diária (erro "resource-exhausted");
 * - pending: há alterações só no telemóvel, à espera de sincronizar.
 */
interface AppStatus {
  quota: boolean
  pending: boolean
}

let state: AppStatus = { quota: false, pending: false }
const listeners = new Set<() => void>()

function set(patch: Partial<AppStatus>) {
  const next = { ...state, ...patch }
  if (next.quota === state.quota && next.pending === state.pending) return
  state = next
  for (const l of listeners) l()
}

export function setPendingWrites(pending: boolean) {
  set({ pending })
}

export function dismissQuota() {
  set({ quota: false })
}

/** O Firestore devolve este código quando a quota diária grátis acaba. */
export function isQuotaError(err: unknown) {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    String((err as { code: unknown }).code).replace(/^firestore\//, '') === 'resource-exhausted'
  )
}

/** Regista um erro na consola e, se for de quota, mostra o aviso na app. */
export function reportError(...args: unknown[]) {
  console.error(...args)
  if (args.some(isQuotaError)) set({ quota: true })
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

export function useAppStatus(): AppStatus {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  )
}
