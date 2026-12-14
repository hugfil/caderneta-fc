// Cores das secções (escolhidas no editor) usadas como fundo de pastilhas com texto.

const DARK = '#03140C'
const LIGHT = '#FFFFFF'

function rgb(hex: string): [number, number, number] | null {
  const m = hex.replace('#', '').match(/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : null
}

function luminance([r, g, b]: [number, number, number]) {
  const lin = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

/** Rácio de contraste WCAG entre duas cores. */
export function contrast(a: string, b: string) {
  const la = luminance(rgb(a) ?? [0, 0, 0])
  const lb = luminance(rgb(b) ?? [0, 0, 0])
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

const toHex = (c: number[]) =>
  '#' + c.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')

/**
 * Fundo e texto para uma pastilha na cor da secção, com pelo menos 4,5:1 (AA para texto
 * pequeno). Escolhe o texto que contrasta mais; se nenhum chega, escurece um pouco o fundo.
 */
export function badgeColors(hex: string): { bg: string; fg: string } {
  let c = rgb(hex)
  if (!c) return { bg: hex, fg: LIGHT }
  for (let i = 0; i < 20; i++) {
    const bg = toHex(c)
    const fg = contrast(DARK, bg) >= contrast(LIGHT, bg) ? DARK : LIGHT
    if (contrast(fg, bg) >= 4.5) return { bg, fg }
    c = c.map((x) => x * 0.96) as [number, number, number]
  }
  return { bg: toHex(c), fg: LIGHT }
}

/** Cor válida em #rrggbb (o que o seletor de cor aceita). */
export function isHex(hex: string) {
  return rgb(hex) !== null
}

/**
 * Fundo e texto para uma secção com uma ou duas cores. Com duas, o fundo divide-se a meio
 * (vertical: esquerda/direita; horizontal: cima/baixo) e o texto, que fica por cima das duas,
 * é o que tiver melhor contraste com a pior delas; se mesmo assim não chegar a 4,5:1, leva um
 * contorno fino na cor oposta para se ler sempre.
 */
export function sectionColors(
  color: string,
  color2?: string,
  pattern: 'v' | 'h' = 'v',
): { background: string; fg: string; outline: string | null } {
  if (!color2 || !rgb(color2) || !rgb(color)) {
    const { bg, fg } = badgeColors(color)
    return { background: bg, fg, outline: null }
  }
  const worst = (fg: string) => Math.min(contrast(fg, color), contrast(fg, color2))
  const fg = worst(DARK) >= worst(LIGHT) ? DARK : LIGHT
  const angle = pattern === 'h' ? '180deg' : '90deg'
  return {
    background: `linear-gradient(${angle}, ${color} 50%, ${color2} 50%)`,
    fg,
    outline: worst(fg) >= 4.5 ? null : fg === DARK ? LIGHT : DARK,
  }
}

/** Sombra de texto que desenha um contorno de 1 px (para a sigla sobre duas cores). */
export function textOutline(c: string) {
  return `1px 0 ${c}, -1px 0 ${c}, 0 1px ${c}, 0 -1px ${c}, 1px 1px ${c}, -1px -1px ${c}, 1px -1px ${c}, -1px 1px ${c}`
}

/** #rrggbb → [tom 0-360, saturação 0-100, luminosidade 0-100]. */
export function hexToHsl(hex: string): [number, number, number] {
  const c = rgb(hex) ?? [0, 0, 0]
  const [r, g, b] = c.map((x) => x / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l * 100]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  const h =
    max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, s * 100, l * 100]
}

/** [tom, saturação, luminosidade] → #rrggbb. */
export function hslToHex(h: number, s: number, l: number) {
  const sat = s / 100
  const lig = l / 100
  const k = (n: number) => (n + h / 30) % 12
  const a = sat * Math.min(lig, 1 - lig)
  const f = (n: number) => lig - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return toHex([f(0) * 255, f(8) * 255, f(4) * 255])
}
