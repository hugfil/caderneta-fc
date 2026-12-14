import { describe, expect, it } from 'vitest'
import { badgeColors, contrast } from './color'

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
