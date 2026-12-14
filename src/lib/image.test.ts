import { describe, expect, it } from 'vitest'
import { AVATAR_SPEC, dataUrlBytes, dataUrlMaxLength, isDataImage, LOGO_SPEC } from './image'

describe('imagens em data URL', () => {
  it('conta os bytes reais do base64', () => {
    expect(dataUrlBytes('data:image/webp;base64,' + btoa('abcd'))).toBe(4)
    expect(dataUrlBytes('data:image/webp;base64,' + btoa('abcde'))).toBe(5)
  })
  it('só aceita imagens em data URL', () => {
    expect(isDataImage('data:image/webp;base64,AAAA')).toBe(true)
    expect(isDataImage('https://lh3.googleusercontent.com/a/x')).toBe(false)
    expect(isDataImage(null)).toBe(false)
  })
  it('os limites cabem nas regras do Firestore', () => {
    // firestore.rules: icon ≤ 16500, avatar ≤ 22000, photoURL das trocas ≤ 24000.
    expect(dataUrlMaxLength(LOGO_SPEC.maxBytes)).toBeLessThanOrEqual(16500)
    expect(dataUrlMaxLength(AVATAR_SPEC.maxBytes)).toBeLessThanOrEqual(22000)
  })
})
