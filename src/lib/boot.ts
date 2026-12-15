// Ecrã de arranque do index.html (#boot): aparece antes de a app carregar e fica enquanto houver
// um <Splash> montado, para a animação não recomeçar quando o React arranca.

let mounted = 0

/** A entrada só se vê uma vez por abertura da app (ex.: depois do login já não se repete). */
export const introPlayed = typeof document !== 'undefined' && !!document.getElementById('boot')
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

/** A entrada (cromo, queda e saltos da bola) dura cerca de 3,3 s: deixa-a acabar e fica
 * mais um instante parada, com a bola a girar. */
const INTRO_MS = 4300

/** Tira o ecrã de arranque (com um fade curto), mas só depois de a entrada acabar. */
export function releaseBoot() {
  const b = bootEl()
  if (!b) return
  setTimeout(
    () => {
      if (mounted > 0) return // voltou a haver um <Splash>: fica
      b.style.opacity = '0'
      setTimeout(() => b.remove(), 200)
    },
    Math.max(0, INTRO_MS - performance.now()),
  )
}

/** Depois do primeiro desenho: se nenhum <Splash> ficou com o ecrã de arranque, sai (no fim da entrada). */
export function releaseBootIfUnused() {
  requestAnimationFrame(() => {
    if (mounted === 0) releaseBoot()
  })
}
