import { useSyncExternalStore } from 'react'

/** Ecrã largo (tablet deitado ou computador, ≥ 768 px): layout de duas colunas. */
const query = '(min-width: 768px)'

function subscribe(cb: () => void) {
  const mq = window.matchMedia(query)
  mq.addEventListener('change', cb)
  return () => mq.removeEventListener('change', cb)
}

export function useWide() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  )
}
