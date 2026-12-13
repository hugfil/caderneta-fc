import { useSyncExternalStore } from 'react'

/**
 * Tema da app: escuro por omissão ("estádio à noite"), claro, ou seguir o sistema.
 * A preferência fica só neste aparelho (localStorage). O index.html aplica-a antes de o
 * React arrancar, para o ecrã não "piscar"; manter a chave e as cores em sintonia com ele.
 */
export type ThemePref = 'system' | 'light' | 'dark'

const KEY = 'cfc:theme'
const BAR = { dark: '#0B0F19', light: '#F3F5F8' } // cor da barra do browser (= token bg)
const listeners = new Set<() => void>()

export function getThemePref(): ThemePref {
  try {
    const v = localStorage.getItem(KEY)
    if (v === 'system' || v === 'light' || v === 'dark') return v
  } catch {
    // localStorage indisponível (modo privado): fica o escuro
  }
  return 'dark'
}

const systemLight = () => window.matchMedia('(prefers-color-scheme: light)')

function apply(pref: ThemePref) {
  const theme = pref === 'system' ? (systemLight().matches ? 'light' : 'dark') : pref
  const root = document.documentElement
  if (theme === 'light') root.dataset.theme = 'light'
  else delete root.dataset.theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR[theme])
}

export function setThemePref(pref: ThemePref) {
  try {
    localStorage.setItem(KEY, pref)
  } catch {
    // sem localStorage vale só para esta sessão
  }
  apply(pref)
  listeners.forEach((l) => l())
}

/** Aplica a preferência guardada e acompanha mudanças do sistema quando é "Sistema". */
export function initTheme() {
  apply(getThemePref())
  systemLight().addEventListener('change', () => {
    if (getThemePref() === 'system') apply('system')
  })
}

export function useThemePref(): [ThemePref, (p: ThemePref) => void] {
  const pref = useSyncExternalStore((cb) => {
    listeners.add(cb)
    return () => listeners.delete(cb)
  }, getThemePref)
  return [pref, setThemePref]
}
