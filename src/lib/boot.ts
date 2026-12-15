// Ecrã de arranque do index.html (#boot): aparece antes de a app carregar e fica enquanto houver
// um <Splash> montado, para a animação não recomeçar quando o React arranca.

let mounted = 0
let removal: ReturnType<typeof setTimeout> | undefined

export function bootEl() {
  return typeof document === 'undefined' ? null : document.getElementById('boot')
}

export function bootLabel(text: string) {
  const s = bootEl()?.querySelector('small')
  if (s) s.textContent = text
}

/** Um <Splash> montou: o ecrã de arranque fica. Devolve a função para quando desmontar. */
export function holdBoot() {
  mounted++
  clearTimeout(removal)
  return () => {
    mounted--
    // Adiado: no StrictMode (desenvolvimento) o efeito desmonta e volta a montar logo a seguir.
    removal = setTimeout(() => {
      if (mounted === 0) releaseBoot()
    })
  }
}

/** Tira o ecrã de arranque (com um fade curto). */
export function releaseBoot() {
  const b = bootEl()
  if (!b) return
  b.style.opacity = '0'
  setTimeout(() => b.remove(), 200)
}

/** Depois do primeiro desenho: se nenhum <Splash> ficou com o ecrã de arranque, sai. */
export function releaseBootIfUnused() {
  requestAnimationFrame(() => {
    if (mounted === 0) releaseBoot()
  })
}
