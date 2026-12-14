import { describe, expect, it } from 'vitest'
import { badgeColors, contrast, hexToHsl, hslToHex, sectionColors } from './color'

describe('badgeColors', () => {
  it('garante 4,5:1 mesmo em cores de meio-tom', () => {
    for (const hex of [
      '#0a8a3a',
      '#e30613',
      '#1d4ed8',
      '#f59e0b',
      '#111827',
      '#0891b2',
      '#65a30d',
      '#ffffff',
    ]) {
      const { bg, fg } = badgeColors(hex)
      expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5)
    }
  })
  it('não mexe numa cor que já contrasta', () => {
    expect(badgeColors('#1d4ed8').bg).toBe('#1d4ed8')
  })
})

describe('cores das secções', () => {
  it('converte hex ↔ hsl sem perder a cor', () => {
    for (const hex of ['#e30613', '#0a8a3a', '#1d4ed8', '#ffffff', '#000000', '#5bb4e5'])
      expect(hslToHex(...hexToHsl(hex))).toBe(hex)
  })
  it('duas cores: metade e metade, com contorno quando o texto não chega a 4,5:1', () => {
    const red = sectionColors('#e30613', '#ffffff', 'v')
    expect(red.background).toBe('linear-gradient(90deg, #e30613 50%, #ffffff 50%)')
    expect(red.outline).not.toBeNull()
    const h = sectionColors('#111827', '#0b2a5b', 'h')
    expect(h.background).toContain('180deg')
    expect(h.fg).toBe('#FFFFFF')
    expect(h.outline).toBeNull()
    expect(sectionColors('#e30613').background).toMatch(/^#/)
  })
})
