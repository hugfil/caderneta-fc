import { useSyncExternalStore } from 'react'

/** Evento do Chrome/Edge/Android para instalar a PWA (não existe nos tipos do TypeScript). */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: BeforeInstallPromptEvent | null = null
let installed = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

// Tem de se apanhar logo ao arrancar: o browser só envia o evento uma vez.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e as BeforeInstallPromptEvent
    emit()
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    installed = true
    emit()
  })
}

function standalone() {
  return (
    installed ||
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

/** iPhone/iPad no Safari: não há botão de instalar, só "Partilhar › Adicionar ao ecrã principal". */
function isIos() {
  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
}

export type InstallState =
  | { kind: 'installed' }
  | { kind: 'prompt'; install: () => Promise<boolean> }
  | { kind: 'ios' }
  | { kind: 'unavailable' }

let cached: InstallState | null = null
function snapshot(): InstallState {
  const next: InstallState = standalone()
    ? { kind: 'installed' }
    : deferred
      ? { kind: 'prompt', install }
      : isIos()
        ? { kind: 'ios' }
        : { kind: 'unavailable' }
  if (!cached || cached.kind !== next.kind) cached = next
  return cached
}

async function install() {
  if (!deferred) return false
  const e = deferred
  deferred = null
  await e.prompt()
  const { outcome } = await e.userChoice
  if (outcome === 'accepted') installed = true
  emit()
  return outcome === 'accepted'
}

export function useInstall() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => {
        listeners.delete(cb)
      }
    },
    snapshot,
    () => ({ kind: 'unavailable' }) as InstallState,
  )
}
