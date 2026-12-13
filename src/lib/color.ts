/** Texto claro ou escuro consoante a cor de fundo. */
export function contrastText(hex: string) {
  const m = hex.replace('#', '').match(/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
  if (!m) return '#F1F5F9'
  const [r, g, b] = m.slice(1).map((x) => parseInt(x, 16) / 255)
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return lum > 0.55 ? '#03140C' : '#F1F5F9'
}
