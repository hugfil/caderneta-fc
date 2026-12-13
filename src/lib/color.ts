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
